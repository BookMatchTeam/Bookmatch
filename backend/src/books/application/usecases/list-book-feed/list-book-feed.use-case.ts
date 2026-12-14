import { FeedCursor } from '../../entities/vo/feed-cursor.vo.js';
import type {
  FeedBook,
  ListBookFeedGateway,
} from './list-book-feed.gateway.js';
import type { ListBookFeedInput } from './list-book-feed.input.js';
import type {
  FeedBookOutput,
  ListBookFeedOutput,
} from './list-book-feed.output.js';

/** Tamanho fixo da página do feed (RN-06). */
export const FEED_PAGE_SIZE = 10;

export interface ListBookFeedDependencies {
  readonly gateway: ListBookFeedGateway;
}

/**
 * Lista, em páginas de 10, os livros disponíveis de outras pessoas da cidade
 * do usuário da sessão, do mais novo para o mais antigo (RN-01 a RN-08).
 */
export class ListBookFeedUseCase {
  constructor(private readonly deps: ListBookFeedDependencies) {}

  async execute(input: ListBookFeedInput): Promise<ListBookFeedOutput> {
    const after =
      input.cursor === undefined
        ? null
        : FeedCursor.decode(input.cursor).position;

    // Um livro a mais diz se existe a página seguinte, sem outra consulta.
    const books = await this.deps.gateway.listFeedBooks({
      viewerId: input.viewerId,
      after,
      limit: FEED_PAGE_SIZE + 1,
    });
    const page = books.slice(0, FEED_PAGE_SIZE);
    const last = page.at(-1);
    const nextCursor =
      books.length > FEED_PAGE_SIZE && last !== undefined
        ? FeedCursor.after({
            createdAt: last.book.createdAt,
            bookId: last.book.id,
          }).encode()
        : null;

    return { items: page.map(toOutput), nextCursor };
  }
}

function toOutput({ book, ownerName }: FeedBook): FeedBookOutput {
  return {
    id: book.id,
    title: book.title.value,
    author: book.author.value,
    condition: book.condition.value,
    shareTypes: book.sharing.types,
    loanDays: book.sharing.loanDays,
    photos: book.photos.map((photo) => ({
      id: photo.id,
      role: photo.role,
      width: photo.width,
      height: photo.height,
    })),
    owner: { id: book.ownerId, name: ownerName },
    createdAt: book.createdAt,
  };
}
