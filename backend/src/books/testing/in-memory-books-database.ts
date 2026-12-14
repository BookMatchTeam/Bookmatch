import type { Book } from '../application/entities/book.entity.js';
import type { CreateBookGateway } from '../application/usecases/create-book/create-book.gateway.js';
import type { GetBookPhotoGateway } from '../application/usecases/get-book-photo/get-book-photo.gateway.js';
import type {
  FeedBook,
  FeedQuery,
  ListBookFeedGateway,
} from '../application/usecases/list-book-feed/list-book-feed.gateway.js';
import type { ListMyBooksGateway } from '../application/usecases/list-my-books/list-my-books.gateway.js';

/** Dados de `users` que o feed lê: nome e cidade (ADR-010). */
export interface UserRecord {
  readonly id: string;
  readonly name: string;
  readonly cityId: number;
}

interface BookRecord {
  readonly book: Book;
  deletedAt: Date | null;
}

/**
 * Banco em memória que implementa os gateways dos casos de uso de `books`,
 * com as mesmas garantias dos adaptadores Prisma: gravação atômica, remoção
 * lógica e ordem do mais novo para o mais antigo.
 */
export class InMemoryBooksDatabase
  implements
    CreateBookGateway,
    ListMyBooksGateway,
    GetBookPhotoGateway,
    ListBookFeedGateway
{
  readonly records: BookRecord[] = [];
  private readonly users = new Map<string, UserRecord>();
  private failNextCreate = false;

  /** Faz a próxima gravação falhar, como uma transação que não confirma. */
  failOnNextCreate(): void {
    this.failNextCreate = true;
  }

  /** Marca o livro como removido (RN-21). */
  remove(bookId: string, at: Date): void {
    const record = this.records.find((item) => item.book.id === bookId);

    if (record === undefined) {
      throw new Error(`Livro ${bookId} não existe.`);
    }

    record.deletedAt = at;
  }

  /** Grava o usuário, ou troca o nome e a cidade de um que já existe. */
  addUser(user: UserRecord): void {
    this.users.set(user.id, user);
  }

  insert(book: Book): void {
    this.records.push({ book, deletedAt: null });
  }

  async createBook(book: Book): Promise<void> {
    if (this.failNextCreate) {
      this.failNextCreate = false;
      throw new Error('falha simulada no banco');
    }

    this.insert(book);
  }

  async listBooksByOwner(ownerId: string): Promise<Book[]> {
    return this.records
      .filter(
        ({ book, deletedAt }) => book.ownerId === ownerId && deletedAt === null,
      )
      .map(({ book }) => book)
      .sort((a, b) => compareNewestFirst(a, b.createdAt, b.id));
  }

  async listFeedBooks({
    viewerId,
    after,
    limit,
  }: FeedQuery): Promise<FeedBook[]> {
    const viewer = this.users.get(viewerId);

    if (viewer === undefined) {
      return [];
    }

    return this.records
      .filter(({ book, deletedAt }) => {
        const owner = this.users.get(book.ownerId);

        return (
          owner?.cityId === viewer.cityId &&
          book.ownerId !== viewerId &&
          book.status === 'AVAILABLE' &&
          deletedAt === null &&
          (after === null ||
            compareNewestFirst(book, after.createdAt, after.bookId) > 0)
        );
      })
      .map(({ book }) => book)
      .sort((a, b) => compareNewestFirst(a, b.createdAt, b.id))
      .slice(0, limit)
      .map((book) => ({ book, ownerName: this.users.get(book.ownerId)!.name }));
  }

  async photoExists(bookId: string, photoId: string): Promise<boolean> {
    return this.records.some(
      ({ book, deletedAt }) =>
        book.id === bookId &&
        deletedAt === null &&
        book.photos.some((photo) => photo.id === photoId),
    );
  }
}

/**
 * Negativo quando `book` vem antes da posição na ordem do mais novo para o
 * mais antigo, desempatada pelo id, como o `orderBy` dos adaptadores Prisma.
 */
function compareNewestFirst(book: Book, createdAt: Date, id: string): number {
  return (
    createdAt.getTime() - book.createdAt.getTime() ||
    (id < book.id ? -1 : id > book.id ? 1 : 0)
  );
}
