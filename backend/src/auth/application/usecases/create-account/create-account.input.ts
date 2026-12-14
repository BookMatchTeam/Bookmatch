export interface CreateAccountInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  /** Código do IBGE da cidade escolhida na lista (localidades RN-19). */
  readonly cityId: number;
  readonly acceptedTerms: boolean;
}
