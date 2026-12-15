export interface MarkLoanRequestsAsSeenGateway {
  /**
   * Marca como vistos, em `now`, os pedidos de `requestIds` que são do livro,
   * estão `PENDING` e ainda não foram vistos. Os demais IDs são ignorados.
   * Devolve `false` quando o livro não é de `userId` ou foi removido.
   */
  markSeen(
    userId: string,
    bookId: string,
    requestIds: readonly string[],
    now: Date,
  ): Promise<boolean>;
}
