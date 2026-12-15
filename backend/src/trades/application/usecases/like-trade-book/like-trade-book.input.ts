export interface LikeTradeBookInput {
  userId: string;
  bookId: string;
  /** Curtida que abriu a estante de troca, quando a curtida vem dela (RN-09). */
  replyToLikeId?: string;
}
