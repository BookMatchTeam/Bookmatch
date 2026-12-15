export interface MarkLoanRequestsAsSeenInput {
  userId: string;
  bookId: string;
  /** Pedidos que a tela de quem pediu mostrou ao abrir (RN-18). */
  requestIds: readonly string[];
}
