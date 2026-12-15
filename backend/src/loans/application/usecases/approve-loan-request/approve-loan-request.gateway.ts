import type {
  LoanBook,
  LoanRequest,
} from '../../entities/loan-request.entity.js';

/** Pedido e livro lidos com o livro travado. */
export interface ApprovalSnapshot {
  request: LoanRequest;
  book: LoanBook;
}

export interface ApproveLoanRequestGateway {
  /**
   * Trava o livro do pedido e lê pedido e livro, só se o livro for de
   * `ownerId` (senão entrega `null`). Grava, na mesma transação, o pedido que
   * `decide` devolver, o livro `LENT` (condicionado a `AVAILABLE`), os outros
   * pedidos pendentes `CLOSED` e a conversa com a mensagem automática
   * (RN-21). Se `decide` lançar, nada é gravado e o erro sobe.
   */
  approveWithLockedBook(
    input: {
      requestId: string;
      ownerId: string;
      conversationId: string;
      messageId: string;
      now: Date;
    },
    decide: (snapshot: ApprovalSnapshot | null) => LoanRequest,
  ): Promise<void>;
}

/** Aviso em tempo real de que a conversa do empréstimo foi aberta. */
export interface LoanApprovedNotifier {
  /** Não lança: uma falha no aviso não desfaz a aprovação. */
  conversationOpened(input: {
    conversationId: string;
    participantIds: readonly string[];
  }): void;
}
