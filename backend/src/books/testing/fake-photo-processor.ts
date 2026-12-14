import { InvalidPhotoException } from '../application/exceptions/invalid-photo.exception.js';
import type {
  PhotoProcessor,
  ProcessedPhoto,
} from '../application/usecases/create-book/photo-processor.gateway.js';

/** Conteúdo que o `FakePhotoProcessor` trata como foto inválida. */
export const INVALID_PHOTO = new TextEncoder().encode('%PDF-1.7');

/**
 * Processador sem imagens de verdade: devolve `webp:` seguido do conteúdo
 * recebido, com 1200 × 1600 px, e recusa `INVALID_PHOTO`.
 */
export class FakePhotoProcessor implements PhotoProcessor {
  readonly processed: Uint8Array[] = [];

  async process(content: Uint8Array): Promise<ProcessedPhoto> {
    if (Buffer.from(content).equals(Buffer.from(INVALID_PHOTO))) {
      throw new InvalidPhotoException();
    }

    this.processed.push(content);

    return {
      content: new Uint8Array([
        ...new TextEncoder().encode('webp:'),
        ...content,
      ]),
      width: 1200,
      height: 1600,
    };
  }
}
