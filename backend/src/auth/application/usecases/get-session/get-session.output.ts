/** Dados públicos da conta dona da sessão. */
export interface GetSessionOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly city: string;
  readonly state: string;
}
