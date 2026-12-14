import { Logger, type LoggerService } from '@nestjs/common';
import type { ObjectStorageService } from '../../../storage/object-storage.service.js';
import { storageKeys } from '../../../storage/storage-keys.js';
import type { AccountFilesStorage } from '../../application/usecases/delete-account/account-files-storage.gateway.js';

/**
 * Apaga do Garage os arquivos de uma conta excluída (ADR-015): a pasta do
 * usuário e a de cada livro, montadas pelo `storageKeys` (ADR-006).
 */
export class GarageAccountFilesStorage implements AccountFilesStorage {
  constructor(
    private readonly objects: ObjectStorageService,
    private readonly logger: LoggerService = new Logger(
      GarageAccountFilesStorage.name,
    ),
  ) {}

  async discard(userId: string, bookIds: readonly string[]): Promise<void> {
    const folders = [
      storageKeys.userFolder(userId),
      ...bookIds.map((bookId) => storageKeys.bookFolder(bookId)),
    ];
    const results = await Promise.allSettled(
      folders.map((folder) => this.objects.deleteFolder(folder)),
    );
    const remaining = folders.filter(
      (_, index) => results[index].status === 'rejected',
    );

    if (remaining.length > 0) {
      // A conta já foi excluída: a resposta não muda (excluir-conta RN-05).
      this.logger.error({
        event: 'account_files_cleanup_failed',
        userId,
        folders: remaining,
      });
    }
  }
}
