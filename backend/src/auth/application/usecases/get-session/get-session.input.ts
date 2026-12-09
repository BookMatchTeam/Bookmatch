export interface GetSessionInput {
  /** `sub` de um JWT já validado pelo guard de sessão (RN-16). */
  readonly userId: string;
}
