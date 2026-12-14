export interface ProfilePhotoReader {
  /** Conteúdo WebP da foto, ou `null` quando o arquivo não existe. */
  read(userId: string, photoId: string): Promise<Uint8Array | null>;
}
