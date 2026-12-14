/** Dados públicos da conta que acabou de entrar. */
export interface SignInOutput {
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
