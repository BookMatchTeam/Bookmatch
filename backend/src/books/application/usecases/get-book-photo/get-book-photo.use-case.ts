import { BookPhotoNotFoundException } from '../../exceptions/book-photo-not-found.exception.js';
import type { BookPhotoReader } from './book-photo-reader.gateway.js';
import type { GetBookPhotoGateway } from './get-book-photo.gateway.js';
import type { GetBookPhotoInput } from './get-book-photo.input.js';
import type { GetBookPhotoOutput } from './get-book-photo.output.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface GetBookPhotoDependencies {
  readonly gateway: GetBookPhotoGateway;
  readonly photoReader: BookPhotoReader;
}

/**
 * Entrega a foto de qualquer livro não removido a quem tem sessão (RN-16,
 * RN-17). Ids fora do formato, foto de outro livro, livro removido ou arquivo
 * ausente respondem do mesmo jeito: foto não encontrada (RN-18).
 */
export class GetBookPhotoUseCase {
  constructor(private readonly deps: GetBookPhotoDependencies) {}

  async execute(input: GetBookPhotoInput): Promise<GetBookPhotoOutput> {
    const { bookId, photoId } = input;

    if (
      !UUID.test(bookId) ||
      !UUID.test(photoId) ||
      !(await this.deps.gateway.photoExists(bookId, photoId))
    ) {
      throw new BookPhotoNotFoundException();
    }

    const content = await this.deps.photoReader.read(bookId, photoId);

    if (content === null) {
      throw new BookPhotoNotFoundException();
    }

    return { content };
  }
}
