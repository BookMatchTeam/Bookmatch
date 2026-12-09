/** Por que a troca do código com o Google falhou. */
export type GoogleOAuthFailureReason =
  /** O endpoint de token respondeu com erro (código errado, secret, URI...). */
  | 'token_request_rejected'
  /** O endpoint de token não respondeu: rede, DNS ou tempo esgotado. */
  | 'token_request_unreachable'
  /** O Google respondeu sem `id_token`. */
  | 'missing_id_token'
  /** O ID token não passou na validação (RN-06). */
  | 'invalid_id_token';

/**
 * Falha da troca do código com o Google. Os `details` só carregam dados
 * seguros para o log: nunca tokens, o código nem o `GOOGLE_CLIENT_SECRET`
 * (RN-07).
 */
export class GoogleOAuthFailure extends Error {
  constructor(
    readonly reason: GoogleOAuthFailureReason,
    readonly details: Readonly<Record<string, string | number>> = {},
    options?: ErrorOptions,
  ) {
    super(`Falha no login Google: ${reason}`, options);
    this.name = 'GoogleOAuthFailure';
  }
}
