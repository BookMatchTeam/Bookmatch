import { UnauthenticatedException } from '../../exceptions/unauthenticated.exception.js';
import type { AccountFilesStorage } from './account-files-storage.gateway.js';
import type { DeleteAccountGateway } from './delete-account.gateway.js';
import type { DeleteAccountInput } from './delete-account.input.js';

/** Exclui de forma permanente a conta da sessão (spec `excluir-conta`). */
export class DeleteAccountUseCase {
  constructor(
    private readonly gateway: DeleteAccountGateway,
    private readonly files: AccountFilesStorage,
  ) {}

  async execute(input: DeleteAccountInput): Promise<void> {
    // O banco vem primeiro: se ele falhar, nenhum arquivo é perdido (RN-05).
    const deleted = await this.gateway.deleteAccount(input.userId);

    if (deleted === null) {
      throw new UnauthenticatedException();
    }

    await this.files.discard(input.userId, deleted.bookIds);
  }
}
