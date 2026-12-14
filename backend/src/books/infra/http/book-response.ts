import { API_PREFIX } from '../../../configure-app.js';
import type { CreateBookOutput } from '../../application/usecases/create-book/create-book.output.js';
import type { FeedBookOutput } from '../../application/usecases/list-book-feed/list-book-feed.output.js';
import type { MyBookOutput } from '../../application/usecases/list-my-books/list-my-books.output.js';
import type { FeedBookResponseDto } from './dto/book-feed.response.dto.js';
import type {
  BookPhotoResponseDto,
  BookResponseDto,
} from './dto/book.response.dto.js';

/** Endereço da rota de foto, relativo à raiz da API (RN-15). */
export function bookPhotoUrl(bookId: string, photoId: string): string {
  return `/${API_PREFIX}/books/${bookId}/photos/${photoId}`;
}

export function toBookResponse(
  book: CreateBookOutput | MyBookOutput,
): BookResponseDto {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    condition: book.condition,
    shareTypes: [...book.shareTypes],
    loanDays: book.loanDays,
    status: book.status,
    photos: toPhotoResponses(book),
    createdAt: book.createdAt.toISOString(),
  };
}

/** Livro do feed (RN-09, RN-10 da spec `descoberta-por-cidade`). */
export function toFeedBookResponse(book: FeedBookOutput): FeedBookResponseDto {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    condition: book.condition,
    shareTypes: [...book.shareTypes],
    loanDays: book.loanDays,
    photos: toPhotoResponses(book),
    owner: { id: book.owner.id, name: book.owner.name },
    createdAt: book.createdAt.toISOString(),
  };
}

function toPhotoResponses(
  book: CreateBookOutput | MyBookOutput | FeedBookOutput,
): BookPhotoResponseDto[] {
  return book.photos.map((photo) => ({
    ...photo,
    url: bookPhotoUrl(book.id, photo.id),
  }));
}
