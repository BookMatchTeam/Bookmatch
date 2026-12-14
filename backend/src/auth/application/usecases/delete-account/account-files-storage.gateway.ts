export interface AccountFilesStorage {
  /**
   * Apaga a pasta do usuário e a de cada livro dele (excluir-conta RN-05).
   * Não falha: os arquivos que ficarem são só registrados.
   */
  discard(userId: string, bookIds: readonly string[]): Promise<void>;
}
