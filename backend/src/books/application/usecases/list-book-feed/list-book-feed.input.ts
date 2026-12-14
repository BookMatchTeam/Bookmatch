export interface ListBookFeedInput {
  /** Usuário da sessão. */
  readonly viewerId: string;
  /** `nextCursor` da página anterior; ausente na primeira página (RN-07). */
  readonly cursor?: string;
}
