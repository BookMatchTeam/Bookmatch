export interface ChangeProfilePhotoInput {
  /** Usuário da sessão. */
  readonly userId: string;
  /** Conteúdo do arquivo recebido no campo `photo`, se houver (RN-02). */
  readonly photo: Uint8Array | undefined;
}
