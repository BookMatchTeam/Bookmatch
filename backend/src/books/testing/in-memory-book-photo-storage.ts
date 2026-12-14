import type { BookPhotoStorage } from '../application/usecases/create-book/book-photo-storage.gateway.js';
import type { BookPhotoReader } from '../application/usecases/get-book-photo/book-photo-reader.gateway.js';

/**
 * Armazenamento de fotos em memória. `failOnSave` faz a gravação de número
 * `n` (contada a partir de 1) falhar, para testar a limpeza da RN-12.
 */
export class InMemoryBookPhotoStorage
  implements BookPhotoStorage, BookPhotoReader
{
  readonly files = new Map<string, Uint8Array>();
  readonly discarded: { bookId: string; photoIds: string[] }[] = [];
  private saves = 0;
  private failingSave: number | null = null;

  failOnSave(n: number): void {
    this.failingSave = n;
  }

  async save(
    bookId: string,
    photoId: string,
    content: Uint8Array,
  ): Promise<void> {
    this.saves += 1;

    if (this.saves === this.failingSave) {
      throw new Error('falha simulada no armazenamento');
    }

    this.files.set(key(bookId, photoId), content);
  }

  async discard(bookId: string, photoIds: readonly string[]): Promise<void> {
    this.discarded.push({ bookId, photoIds: [...photoIds] });

    for (const photoId of photoIds) {
      this.files.delete(key(bookId, photoId));
    }
  }

  async read(bookId: string, photoId: string): Promise<Uint8Array | null> {
    return this.files.get(key(bookId, photoId)) ?? null;
  }

  has(bookId: string, photoId: string): boolean {
    return this.files.has(key(bookId, photoId));
  }
}

function key(bookId: string, photoId: string): string {
  return `${bookId}/${photoId}`;
}
