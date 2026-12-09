/** Dados públicos da conta que acabou de entrar. */
export interface SignInOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly city: string;
  readonly state: string;
}
