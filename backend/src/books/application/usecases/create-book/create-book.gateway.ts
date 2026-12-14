import type { Book } from '../../entities/book.entity.js';

export interface CreateBookGateway {
  /**
   * Grava o livro, as formas de compartilhamento e as fotos numa única
   * transação (RN-11).
   */
  createBook(book: Book): Promise<void>;
}
