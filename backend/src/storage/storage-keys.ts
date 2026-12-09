/**
 * Organização das pastas (prefixos de chave) do bucket. Toda chave de objeto
 * é montada aqui, para que o bucket siga um único formato. Detalhes e motivos
 * em `docs/specs/armazenamento-arquivos/spec.md` e no ADR-006.
 *
 * ```text
 * <bucket>/
 * |-- users/<userId>/profile-photo/<photoId>.webp
 * `-- books/<bookId>/photos/<photoId>.webp
 * ```
 *
 * Os arquivos ficam na pasta do dono: o usuário ou o livro. Assim dá para
 * listar ou apagar tudo de um dono pelo prefixo, e a foto de um livro continua
 * no lugar quando o livro troca de dono.
 */
export const storageKeys = {
  profilePhoto: (userId: string, photoId: string): string =>
    `${storageKeys.userFolder(userId)}profile-photo/${segment(photoId)}.webp`,

  bookPhoto: (bookId: string, photoId: string): string =>
    `${storageKeys.bookFolder(bookId)}photos/${segment(photoId)}.webp`,

  /** Pasta com todos os arquivos de um usuário. */
  userFolder: (userId: string): string => `users/${segment(userId)}/`,

  /** Pasta com todos os arquivos de um livro. */
  bookFolder: (bookId: string): string => `books/${segment(bookId)}/`,
} as const;

/**
 * Os identificadores são UUIDs (ADR-002). Aceitar só letras, números e hífen
 * impede que um valor crie pastas novas ou aponte para a pasta de outro dono.
 */
function segment(id: string): string {
  if (!/^[A-Za-z0-9-]+$/.test(id)) {
    throw new Error(
      `Identificador inválido para chave de armazenamento: ${JSON.stringify(id)}`,
    );
  }

  return id;
}
