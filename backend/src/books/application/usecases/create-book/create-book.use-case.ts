import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { Book } from '../../entities/book.entity.js';
import {
  BookPhoto,
  type BookPhotoRole,
} from '../../entities/book-photo.entity.js';
import { BookAuthor } from '../../entities/vo/book-author.vo.js';
import { BookCondition } from '../../entities/vo/book-condition.vo.js';
import { BookTitle } from '../../entities/vo/book-title.vo.js';
import { Sharing } from '../../entities/vo/sharing.vo.js';
import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';
import { PhotoTooLargeException } from '../../exceptions/photo-too-large.exception.js';
import type { BookPhotoStorage } from './book-photo-storage.gateway.js';
import type { CreateBookGateway } from './create-book.gateway.js';
import type { CreateBookInput, CreateBookPhotos } from './create-book.input.js';
import type { CreateBookOutput } from './create-book.output.js';
import type { PhotoProcessor } from './photo-processor.gateway.js';

/** Tamanho máximo de cada arquivo de foto recebido: 10 MB (RN-07). */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

const PHOTO_FIELDS: readonly [keyof CreateBookPhotos, BookPhotoRole][] = [
  ['cover', 'COVER'],
  ['pages', 'PAGES'],
  ['detail', 'DETAIL'],
];

export interface CreateBookDependencies {
  readonly gateway: CreateBookGateway;
  readonly photoProcessor: PhotoProcessor;
  readonly photoStorage: BookPhotoStorage;
  readonly idGenerator: IdGenerator;
  readonly clock: Clock;
}

/**
 * Publica um livro na estante do usuário da sessão, com as fotos tratadas e
 * gravadas no armazenamento, na ordem da RN-11: validar, tratar, gravar as
 * fotos e gravar o livro. Se uma gravação falhar, apaga as fotos (RN-12).
 */
export class CreateBookUseCase {
  constructor(private readonly deps: CreateBookDependencies) {}

  async execute(input: CreateBookInput): Promise<CreateBookOutput> {
    // 1. Campos de texto e presença das fotos (RN-01 a RN-07).
    const title = BookTitle.create(input.title);
    const author = BookAuthor.create(input.author);
    const condition = BookCondition.create(input.condition);
    const sharing = Sharing.create(input.shareTypes, input.loanDays);
    const uploads = this.collectUploads(input.photos);

    // 2. Tratamento, uma foto por vez para limitar a memória (RN-08, RN-09).
    const processed = [];
    for (const upload of uploads) {
      processed.push({
        role: upload.role,
        ...(await this.deps.photoProcessor.process(upload.content)),
      });
    }

    const now = this.deps.clock.now();
    const bookId = this.deps.idGenerator.generate();
    const files = processed.map((photo) => ({
      content: photo.content,
      photo: BookPhoto.create({
        id: this.deps.idGenerator.generate(),
        role: photo.role,
        width: photo.width,
        height: photo.height,
        sizeBytes: photo.content.byteLength,
        now,
      }),
    }));
    const book = Book.publish({
      id: bookId,
      ownerId: input.ownerId,
      title,
      author,
      condition,
      sharing,
      photos: files.map(({ photo }) => photo),
      now,
    });

    // 3 e 4. Fotos no armazenamento e livro no banco (RN-10, RN-11).
    const attempted: string[] = [];
    try {
      for (const { photo, content } of files) {
        // Entra antes de gravar: uma gravação que expira pode ter chegado ao
        // armazenamento mesmo assim.
        attempted.push(photo.id);
        await this.deps.photoStorage.save(bookId, photo.id, content);
      }

      await this.deps.gateway.createBook(book);
    } catch (error) {
      await this.deps.photoStorage.discard(bookId, attempted);
      throw error;
    }

    return {
      id: book.id,
      title: book.title.value,
      author: book.author.value,
      condition: book.condition.value,
      shareTypes: book.sharing.types,
      loanDays: book.sharing.loanDays,
      status: book.status,
      photos: book.photos.map((photo) => ({
        id: photo.id,
        role: photo.role,
        width: photo.width,
        height: photo.height,
      })),
      createdAt: book.createdAt,
    };
  }

  private collectUploads(
    photos: CreateBookPhotos,
  ): { role: BookPhotoRole; content: Uint8Array }[] {
    if (photos.cover === undefined || photos.pages === undefined) {
      throw new InvalidBookDataException(
        'Envie a foto da capa e a das páginas.',
      );
    }

    const uploads = PHOTO_FIELDS.flatMap(([field, role]) => {
      const content = photos[field];
      return content === undefined ? [] : [{ role, content }];
    });

    if (uploads.some(({ content }) => content.byteLength > MAX_PHOTO_BYTES)) {
      throw new PhotoTooLargeException();
    }

    return uploads;
  }
}
