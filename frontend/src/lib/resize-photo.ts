const JPEG_QUALITY = 0.85

/** A foto não pôde ser lida pelo navegador, por exemplo um HEIC. */
export class UnreadablePhotoError extends Error {
  constructor(options?: ErrorOptions) {
    super('Não foi possível ler esta foto. Tente outra.', options)
    this.name = 'UnreadablePhotoError'
  }
}

export interface ResizePhotoOptions {
  /** Lado máximo da foto reduzida, em px. A foto nunca é ampliada. */
  maxSide: number
}

/**
 * Gira a foto conforme o EXIF, reduz para caber em `maxSide` × `maxSide` px
 * sem ampliar e converte para JPEG com qualidade 0,85. A redução deixa o envio
 * leve no celular. A API trata a foto de novo antes de gravar.
 */
export async function resizePhoto(
  file: Blob,
  { maxSide }: ResizePhotoOptions,
): Promise<Blob> {
  let bitmap: ImageBitmap

  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (error) {
    throw new UnreadablePhotoError({ cause: error })
  }

  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')

    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) throw new UnreadablePhotoError()

    context.drawImage(bitmap, 0, 0, width, height)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new UnreadablePhotoError())),
        'image/jpeg',
        JPEG_QUALITY,
      )
    })
  } finally {
    bitmap.close()
  }
}
