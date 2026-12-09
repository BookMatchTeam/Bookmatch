/** Confere uma senha contra o hash salvo (RN-02). */
export interface PasswordVerifier {
  verify(passwordHash: string, password: string): Promise<boolean>;
}
