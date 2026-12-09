export interface SignInInput {
  readonly email: string;
  /** Conferida só contra o hash; as regras de formato não se aplicam (RN-02). */
  readonly password: string;
}
