/** Identidade lida do ID token do Google, já com a assinatura conferida. */
export interface GoogleSignInInput {
  /** `sub` do Google: identifica a conta Google para sempre. */
  readonly subject: string;
  /** E-mail como o Google o envia; o caso de uso normaliza (RN-09). */
  readonly email: string;
  /** `email_verified` do ID token (RN-08). */
  readonly emailVerified: boolean;
  /** Nome da conta Google, para preencher o cadastro (RN-16). */
  readonly name: string;
}
