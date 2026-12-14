export interface ProfilePhotoStorage {
  /** Grava a foto tratada na pasta do usuário (RN-08). */
  save(userId: string, photoId: string, content: Uint8Array): Promise<void>;

  /**
   * Apaga uma foto que deixou de ser usada (RN-09, RN-10). Nunca rejeita: uma
   * falha ao apagar é registrada no log pelo adaptador (RN-11).
   */
  discard(userId: string, photoId: string): Promise<void>;
}
