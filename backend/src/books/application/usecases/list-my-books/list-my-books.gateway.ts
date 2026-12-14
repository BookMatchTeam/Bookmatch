import type { Book } from '../../entities/book.entity.js';

export interface ListMyBooksGateway {
  /**
   * Livros não removidos do dono (RN-21), do mais novo para o mais antigo
   * (RN-14).
   */
  listBooksByOwner(ownerId: string): Promise<Book[]>;
}
