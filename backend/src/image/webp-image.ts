import sharp from 'sharp';

/**
 * Tratamento de imagens com o `sharp`, usado pelos domínios que recebem fotos
 * (`books` e `profiles`). Cada domínio define as próprias medidas e traduz
 * `UnreadableImageError` para a sua exception (spec `foto-perfil` RN-06).
 */

/** Formatos aceitos, identificados pelo conteúdo. */
const ACCEPTED_FORMATS: ReadonlySet<string> = new Set(['jpeg', 'png', 'webp']);

/** Limite de 40 megapixels. */
const MAX_PIXELS = 40_000_000;

const WEBP_QUALITY = 80;

export interface WebpOptions {
  /** Lado máximo da imagem gravada. A imagem nunca é ampliada. */
  readonly maxSide: number;
  /** Recorta o centro num quadrado com o menor lado da imagem. */
  readonly square?: boolean;
}

/** Imagem WebP pronta para gravar, sem metadados. */
export interface WebpImage {
  readonly content: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/**
 * O arquivo não é JPEG, PNG ou WebP, está corrompido ou passa de 40
 * megapixels.
 */
export class UnreadableImageError extends Error {
  constructor(options?: ErrorOptions) {
    super('Imagem ilegível ou fora dos formatos aceitos', options);
    this.name = 'UnreadableImageError';
  }
}

/**
 * Identifica o formato pelo conteúdo, gira a imagem conforme o EXIF, reduz
 * (e, se pedido, recorta num quadrado), converte para WebP com qualidade 80 e
 * fica só com o primeiro quadro de uma imagem animada. O `sharp` não copia
 * nenhum metadado para a saída a menos que isso seja pedido: EXIF, GPS, XMP e
 * ICC ficam de fora.
 */
export async function convertToWebp(
  content: Uint8Array,
  options: WebpOptions,
): Promise<WebpImage> {
  try {
    const image = sharp(content, {
      // Lê só o primeiro quadro de uma imagem animada.
      animated: false,
      // Um arquivo truncado gera só um aviso no decodificador: é recusado.
      failOn: 'warning',
      // Protege contra imagens que ocupam muita memória ao decodificar.
      limitInputPixels: MAX_PIXELS,
    });
    const { format, width, height, autoOrient } = await image.metadata();

    if (!ACCEPTED_FORMATS.has(format) || width * height > MAX_PIXELS) {
      throw new UnreadableImageError();
    }

    if (options.square) {
      const side = Math.min(
        autoOrient.width,
        autoOrient.height,
        options.maxSide,
      );
      image.resize(side, side, { fit: 'cover', position: 'centre' });
    } else {
      image.resize(options.maxSide, options.maxSide, {
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    const { data, info } = await image
      .rotate()
      .webp({ quality: WEBP_QUALITY })
      .toBuffer({ resolveWithObject: true });

    return {
      content: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      width: info.width,
      height: info.height,
    };
  } catch (error) {
    if (error instanceof UnreadableImageError) {
      throw error;
    }

    // Erros do decodificador: arquivo que não é imagem ou está corrompido.
    throw new UnreadableImageError({ cause: error });
  }
}
