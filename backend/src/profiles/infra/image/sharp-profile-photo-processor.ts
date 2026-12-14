import {
  convertToWebp,
  UnreadableImageError,
} from '../../../image/webp-image.js';
import { InvalidProfilePhotoException } from '../../application/exceptions/invalid-profile-photo.exception.js';
import type {
  ProcessedProfilePhoto,
  ProfilePhotoProcessor,
} from '../../application/usecases/change-profile-photo/profile-photo-processor.gateway.js';

/** Lado máximo da foto de perfil gravada (RN-05). */
const MAX_SIDE = 512;

/**
 * Trata a foto de perfil com o módulo `image` (RN-04, RN-05): recorta o
 * centro num quadrado de até 512 px, converte para WebP e remove os
 * metadados.
 */
export class SharpProfilePhotoProcessor implements ProfilePhotoProcessor {
  async process(content: Uint8Array): Promise<ProcessedProfilePhoto> {
    try {
      const image = await convertToWebp(content, {
        maxSide: MAX_SIDE,
        square: true,
      });

      return { content: image.content };
    } catch (error) {
      if (error instanceof UnreadableImageError) {
        throw new InvalidProfilePhotoException({ cause: error });
      }

      throw error;
    }
  }
}
