import sharp from 'sharp';
import { InvalidPhotoException } from '../../application/exceptions/invalid-photo.exception.js';
import type {
  PhotoProcessor,
  ProcessedPhoto,
} from '../../application/usecases/create-book/photo-processor.gateway.js';

/** Formatos aceitos, identificados pelo conteúdo (RN-08). */
const ACCEPTED_FORMATS: ReadonlySet<string> = new Set(['jpeg', 'png', 'webp']);

/** Limite de 40 megapixels (RN-08). */
const MAX_PIXELS = 40_000_000;

/** Lado máximo da foto gravada (RN-09). */
const MAX_SIDE = 1600;

const WEBP_QUALITY = 80;

/**
 * Trata as fotos com o `sharp` (RN-08, RN-09). O `sharp` não copia nenhum
 * metadado para a saída a menos que isso seja pedido: EXIF, GPS, XMP e ICC
 * ficam de fora.
 */
export class SharpPhotoProcessor implements PhotoProcessor {
  async process(content: Uint8Array): Promise<ProcessedPhoto> {
    try {
      const image = sharp(content, {
        // Lê só o primeiro quadro de uma imagem animada.
        animated: false,
        // Um arquivo truncado gera só um aviso no decodificador: é recusado.
        failOn: 'warning',
        // Protege contra imagens que ocupam muita memória ao decodificar.
        limitInputPixels: MAX_PIXELS,
      });
      const { format, width, height } = await image.metadata();

      if (!ACCEPTED_FORMATS.has(format) || width * height > MAX_PIXELS) {
        throw new InvalidPhotoException();
      }

      const { data, info } = await image
        .rotate()
        .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer({ resolveWithObject: true });

      return {
        content: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
        width: info.width,
        height: info.height,
      };
    } catch (error) {
      if (error instanceof InvalidPhotoException) {
        throw error;
      }

      // Erros do decodificador: arquivo que não é imagem ou está corrompido.
      throw new InvalidPhotoException({ cause: error });
    }
  }
}
