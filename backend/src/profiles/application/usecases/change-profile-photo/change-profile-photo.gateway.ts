export interface ProfilePhotoReplacement {
  /** Foto que era a atual antes da troca, ou `null` se não havia. */
  readonly previousPhotoId: string | null;
}

export interface ChangeProfilePhotoGateway {
  /**
   * Troca o id da foto atual do usuário e devolve o anterior, lidos e
   * gravados na mesma transação (RN-09). Devolve `null` quando o usuário não
   * existe (RN-13).
   */
  replaceProfilePhoto(
    userId: string,
    photoId: string,
  ): Promise<ProfilePhotoReplacement | null>;
}
