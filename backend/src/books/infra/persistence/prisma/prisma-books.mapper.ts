import { Book } from '../../../application/entities/book.entity.js';
import { BookPhoto } from '../../../application/entities/book-photo.entity.js';
import { BookAuthor } from '../../../application/entities/vo/book-author.vo.js';
import { BookCondition } from '../../../application/entities/vo/book-condition.vo.js';
import { BookTitle } from '../../../application/entities/vo/book-title.vo.js';
import { Sharing } from '../../../application/entities/vo/sharing.vo.js';
import type { Prisma } from '../../../../generated/prisma/client.js';

/** Livro com as formas e as fotos, como as leituras o buscam. */
export const BOOK_INCLUDE = {
  shareTypes: true,
  photos: true,
} as const satisfies Prisma.BookInclude;

export type BookRow = Prisma.BookGetPayload<{ include: typeof BOOK_INCLUDE }>;

export function toBook(row: BookRow): Book {
  return Book.restore({
    id: row.id,
    ownerId: row.ownerId,
    title: BookTitle.create(row.title),
    author: BookAuthor.create(row.author),
    condition: BookCondition.create(row.condition),
    sharing: Sharing.create(
      row.shareTypes.map(({ shareType }) => shareType),
      row.loanDays,
    ),
    status: row.status,
    photos: row.photos.map((photo) =>
      BookPhoto.restore({
        id: photo.id,
        role: photo.role,
        width: photo.width,
        height: photo.height,
        sizeBytes: photo.sizeBytes,
        createdAt: photo.createdAt,
      }),
    ),
    createdAt: row.createdAt,
  });
}
