export interface BookPhotoStorage {
  /** Grava a foto tratada na pasta do livro (RN-10). */
  save(bookId: string, photoId: string, content: Uint8Array): Promise<void>;

  /**
   * Apaga as fotos de um livro que não chegou a ser gravado (RN-12). Nunca
   * rejeita: uma falha ao apagar é registrada no log pelo adaptador.
   */
  discard(bookId: string, photoIds: readonly string[]): Promise<void>;
}
