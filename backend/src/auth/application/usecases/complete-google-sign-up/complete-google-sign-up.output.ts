/** Dados públicos da conta criada pelo Google. */
export interface CompleteGoogleSignUpOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  /** Município do IBGE onde a pessoa mora (localidades RN-20). */
  readonly city: {
    readonly id: number;
    readonly name: string;
    readonly uf: string;
  };
  /** Foto de perfil atual, ou `null` (foto-perfil RN-15). */
  readonly profilePhotoId: string | null;
  readonly profilePromptPending: boolean;
}
