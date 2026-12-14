/** Lado máximo da foto enviada à API (RN-25). */
const MAX_SIDE = 2048
const JPEG_QUALITY = 0.85

/** A foto não pôde ser lida pelo navegador, por exemplo um HEIC (RN-26). */
export class UnreadablePhotoError extends Error {
  constructor(options?: ErrorOptions) {
    super('Não foi possível ler esta foto. Tente outra.', options)
    this.name = 'UnreadablePhotoError'
  }
}

/**
 * Gira a foto conforme o EXIF, reduz para caber em 2048 × 2048 px sem
 * ampliar e converte para JPEG com qualidade 0,85 (RN-25). A redução deixa o
 * envio leve no celular. A API trata a foto de novo antes de gravar.
 */
export async function resizePhoto(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap

  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (error) {
    throw new UnreadablePhotoError({ cause: error })
  }

  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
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
