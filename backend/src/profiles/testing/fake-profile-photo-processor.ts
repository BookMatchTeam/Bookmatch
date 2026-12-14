import { InvalidProfilePhotoException } from '../application/exceptions/invalid-profile-photo.exception.js';
import type {
  ProcessedProfilePhoto,
  ProfilePhotoProcessor,
} from '../application/usecases/change-profile-photo/profile-photo-processor.gateway.js';

/** Conteúdo que o `FakeProfilePhotoProcessor` trata como foto inválida. */
export const INVALID_PROFILE_PHOTO = new TextEncoder().encode('%PDF-1.7');

/**
 * Processador sem imagens de verdade: devolve `webp:` seguido do conteúdo
 * recebido e recusa `INVALID_PROFILE_PHOTO`.
 */
export class FakeProfilePhotoProcessor implements ProfilePhotoProcessor {
  async process(content: Uint8Array): Promise<ProcessedProfilePhoto> {
    if (Buffer.from(content).equals(Buffer.from(INVALID_PROFILE_PHOTO))) {
      throw new InvalidProfilePhotoException();
    }

    return {
      content: new Uint8Array([
        ...new TextEncoder().encode('webp:'),
        ...content,
      ]),
    };
  }
}
