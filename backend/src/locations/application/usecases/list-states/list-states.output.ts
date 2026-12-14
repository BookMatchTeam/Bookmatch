/** Um estado do IBGE: código de 2 dígitos, sigla e nome. */
export interface StateOutput {
  readonly id: number;
  readonly uf: string;
  readonly name: string;
}
