import {
  convertToWebp,
  UnreadableImageError,
} from '../../../image/webp-image.js';
import { InvalidPhotoException } from '../../application/exceptions/invalid-photo.exception.js';
import type {
  PhotoProcessor,
  ProcessedPhoto,
} from '../../application/usecases/create-book/photo-processor.gateway.js';

/** Lado máximo da foto gravada (RN-09). */
const MAX_SIDE = 1600;

/**
 * Trata as fotos de livro com o módulo `image` (RN-08, RN-09): reduz para
 * caber em 1600 × 1600 px, converte para WebP e remove os metadados.
 */
export class SharpPhotoProcessor implements PhotoProcessor {
  async process(content: Uint8Array): Promise<ProcessedPhoto> {
    try {
      return await convertToWebp(content, { maxSide: MAX_SIDE });
    } catch (error) {
      if (error instanceof UnreadableImageError) {
        throw new InvalidPhotoException({ cause: error });
      }

      throw error;
    }
  }
}
