export interface GetProfilePhotoGateway {
  /**
   * Id da foto atual do usuário, ou `null` se ele não tem foto ou não existe
   * (RN-17).
   */
  findCurrentPhotoId(userId: string): Promise<string | null>;
}
