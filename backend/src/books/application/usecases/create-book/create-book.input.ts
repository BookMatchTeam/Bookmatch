/** Arquivos recebidos, um por campo (RN-06). */
export interface CreateBookPhotos {
  readonly cover?: Uint8Array;
  readonly pages?: Uint8Array;
  readonly detail?: Uint8Array;
}

export interface CreateBookInput {
  /** Usuário da sessão, dono do livro (RN-05). */
  readonly ownerId: string;
  readonly title: string;
  readonly author: string;
  readonly condition: string;
  readonly shareTypes: readonly string[];
  /** `null` quando não foi enviado. */
  readonly loanDays: number | null;
  readonly photos: CreateBookPhotos;
}
