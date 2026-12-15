import type {
  LoanBook,
  LoanRequest,
} from '../../entities/loan-request.entity.js';

/** O que o caso de uso lê com o livro travado. */
export interface RequestLoanSnapshot {
  /** `null` quando o livro não existe. */
  book: LoanBook | null;
  /** Se quem pede já tem um pedido do livro, em qualquer status (RN-06). */
  alreadyRequested: boolean;
}

export interface RequestLoanGateway {
  /**
   * Trava o livro, lê o estado com `snapshot` e grava o pedido que `decide`
   * devolver, tudo na mesma transação: pedidos e aprovações do mesmo livro
   * esperam a vez. Se `decide` lançar, nada é gravado e o erro sobe.
   *
   * Uma violação da unicidade `(book_id, requester_id)` sobe como
   * `LOAN_ALREADY_REQUESTED`.
   */
  requestWithLockedBook(
    bookId: string,
    requesterId: string,
    decide: (snapshot: RequestLoanSnapshot) => LoanRequest,
  ): Promise<LoanRequest>;
}
