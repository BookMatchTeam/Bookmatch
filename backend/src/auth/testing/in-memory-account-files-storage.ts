import type { AccountFilesStorage } from '../application/usecases/delete-account/account-files-storage.gateway.js';

/** Registra as pastas que a exclusão da conta mandou apagar. */
export class InMemoryAccountFilesStorage implements AccountFilesStorage {
  readonly discarded: { userId: string; bookIds: string[] }[] = [];

  async discard(userId: string, bookIds: readonly string[]): Promise<void> {
    this.discarded.push({ userId, bookIds: [...bookIds] });
  }
}
