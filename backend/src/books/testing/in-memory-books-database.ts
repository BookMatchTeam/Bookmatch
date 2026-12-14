import type { Book } from '../application/entities/book.entity.js';
import type { CreateBookGateway } from '../application/usecases/create-book/create-book.gateway.js';
import type { GetBookPhotoGateway } from '../application/usecases/get-book-photo/get-book-photo.gateway.js';
import type { ListMyBooksGateway } from '../application/usecases/list-my-books/list-my-books.gateway.js';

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
  implements CreateBookGateway, ListMyBooksGateway, GetBookPhotoGateway
{
  readonly records: BookRecord[] = [];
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
      .sort(
        (a, b) =>
          b.createdAt.getTime() - a.createdAt.getTime() ||
          b.id.localeCompare(a.id),
      );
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
