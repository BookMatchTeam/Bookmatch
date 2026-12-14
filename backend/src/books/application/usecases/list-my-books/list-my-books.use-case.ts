import type { ListMyBooksGateway } from './list-my-books.gateway.js';
import type { ListMyBooksInput } from './list-my-books.input.js';
import type { ListMyBooksOutput } from './list-my-books.output.js';

export interface ListMyBooksDependencies {
  readonly gateway: ListMyBooksGateway;
}

/**
 * Lista os livros não removidos do usuário da sessão, do mais novo para o
 * mais antigo, sem paginação (RN-14), com as fotos em ordem (RN-15).
 */
export class ListMyBooksUseCase {
  constructor(private readonly deps: ListMyBooksDependencies) {}

  async execute(input: ListMyBooksInput): Promise<ListMyBooksOutput> {
    const books = await this.deps.gateway.listBooksByOwner(input.ownerId);

    return books.map((book) => ({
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
    }));
  }
}
