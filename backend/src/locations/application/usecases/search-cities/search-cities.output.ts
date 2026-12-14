/** Um município do IBGE com a sigla do seu estado. */
export interface CityOutput {
  readonly id: number;
  readonly name: string;
  readonly uf: string;
}
