import type { Book } from '../../entities/book.entity.js';
import type { FeedPosition } from '../../entities/vo/feed-cursor.vo.js';

export interface FeedQuery {
  /** Usuário da sessão, que vê o feed. */
  readonly viewerId: string;
  /** Último livro da página anterior; `null` na primeira página. */
  readonly after: FeedPosition | null;
  readonly limit: number;
}

/** Livro do feed com o nome do dono (RN-09). */
export interface FeedBook {
  readonly book: Book;
  readonly ownerName: string;
}

export interface ListBookFeedGateway {
  /**
   * Livros `AVAILABLE` e não removidos de outros donos da cidade atual do
   * usuário da sessão (RN-01 a RN-04), do mais novo para o mais antigo,
   * desempatados pelo id (RN-05), depois de `after` e no máximo `limit`.
   * Sem o usuário da sessão no banco, devolve lista vazia.
   */
  listFeedBooks(query: FeedQuery): Promise<FeedBook[]>;
}
