import { Book, type BookStatus } from '../application/entities/book.entity.js';
import {
  BookPhoto,
  type BookPhotoRole,
} from '../application/entities/book-photo.entity.js';
import { BookAuthor } from '../application/entities/vo/book-author.vo.js';
import { BookCondition } from '../application/entities/vo/book-condition.vo.js';
import { BookTitle } from '../application/entities/vo/book-title.vo.js';
import { Sharing } from '../application/entities/vo/sharing.vo.js';

export interface BookFixture {
  readonly id?: string;
  readonly ownerId?: string;
  readonly title?: string;
  readonly status?: BookStatus;
  readonly createdAt?: Date;
  readonly photoIds?: Partial<Record<BookPhotoRole, string>>;
}

/** Livro gravado, para preparar o estado dos testes. */
export function bookFixture(data: BookFixture = {}): Book {
  const id = data.id ?? 'book-1';
  const createdAt = data.createdAt ?? new Date('2026-12-14T15:30:00.000Z');
  const photoIds = data.photoIds ?? {
    COVER: `${id}-cover`,
    PAGES: `${id}-pages`,
  };

  return Book.restore({
    id,
    ownerId: data.ownerId ?? 'user-1',
    title: BookTitle.create(data.title ?? 'Macunaíma'),
    author: BookAuthor.create('Mário de Andrade'),
    condition: BookCondition.create('GOOD'),
    sharing: Sharing.create(['LOAN', 'TRADE'], 21),
    status: data.status ?? 'AVAILABLE',
    photos: Object.entries(photoIds).map(([role, photoId]) =>
      BookPhoto.restore({
        id: photoId,
        role: role as BookPhotoRole,
        width: 1200,
        height: 1600,
        sizeBytes: 184_320,
        createdAt,
      }),
    ),
    createdAt,
  });
}
