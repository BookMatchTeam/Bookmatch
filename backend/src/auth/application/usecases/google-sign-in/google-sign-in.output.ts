/** Dados públicos da conta que entrou pelo Google. */
export interface GoogleSignInAccount {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  /** Município do IBGE onde a pessoa mora (localidades RN-20). */
  readonly city: {
    readonly id: number;
    readonly name: string;
    readonly uf: string;
  };
}

/**
 * Resultado da entrada pelo Google: a conta encontrada (RN-11 a RN-13) ou os
 * dados para começar o cadastro, sem conta criada ainda (RN-15).
 */
export type GoogleSignInOutput =
  | { readonly kind: 'account'; readonly account: GoogleSignInAccount }
  | {
      readonly kind: 'signup';
      readonly subject: string;
      /** E-mail já normalizado (RN-09). */
      readonly email: string;
      readonly name: string;
    };
