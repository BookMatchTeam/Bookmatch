export interface CompleteGoogleSignUpInput {
  /** `sub` do Google, lido do cookie de cadastro. */
  readonly subject: string;
  /** E-mail do Google, lido do cookie de cadastro; não é editável. */
  readonly email: string;
  readonly name: string;
  readonly city: string;
  readonly state: string;
  readonly acceptedTerms: boolean;
}
