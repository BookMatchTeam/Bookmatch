/** O que foi apagado junto com a conta e ainda tem arquivos no Garage. */
export interface DeletedAccount {
  /** Todos os livros do usuário, inclusive os removidos logicamente. */
  readonly bookIds: readonly string[];
}

export interface DeleteAccountGateway {
  /**
   * Apaga o usuário e, em cascata, tudo o que é dele (excluir-conta RN-04),
   * numa única operação. Devolve `null` se a conta não existe.
   */
  deleteAccount(userId: string): Promise<DeletedAccount | null>;
}
