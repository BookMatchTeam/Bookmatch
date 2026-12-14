export interface BookPhotoReader {
  /** Conteúdo WebP da foto, ou `null` quando o arquivo não existe. */
  read(bookId: string, photoId: string): Promise<Uint8Array | null>;
}
