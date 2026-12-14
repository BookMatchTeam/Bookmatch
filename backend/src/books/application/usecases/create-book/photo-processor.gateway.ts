/** Foto pronta para gravar: WebP sem metadados (RN-09). */
export interface ProcessedPhoto {
  readonly content: Uint8Array;
  readonly width: number;
  readonly height: number;
}

export interface PhotoProcessor {
  /**
   * Identifica o formato pelo conteúdo e trata a foto (RN-08, RN-09). Lança
   * `InvalidPhotoException` quando o arquivo não é JPEG, PNG ou WebP, está
   * corrompido ou passa de 40 megapixels.
   */
  process(content: Uint8Array): Promise<ProcessedPhoto>;
}
