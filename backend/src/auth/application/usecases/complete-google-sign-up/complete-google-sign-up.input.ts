export interface CompleteGoogleSignUpInput {
  /** `sub` do Google, lido do cookie de cadastro. */
  readonly subject: string;
  /** E-mail do Google, lido do cookie de cadastro; não é editável. */
  readonly email: string;
  readonly name: string;
  /** Código do IBGE da cidade escolhida na lista (localidades RN-19). */
  readonly cityId: number;
  readonly acceptedTerms: boolean;
}
