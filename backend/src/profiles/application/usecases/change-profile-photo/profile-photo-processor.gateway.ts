/** Foto pronta para gravar: WebP quadrado, sem metadados (RN-05). */
export interface ProcessedProfilePhoto {
  readonly content: Uint8Array;
}

export interface ProfilePhotoProcessor {
  /**
   * Identifica o formato pelo conteúdo e trata a foto (RN-04, RN-05). Lança
   * `InvalidProfilePhotoException` quando o arquivo não é JPEG, PNG ou WebP,
   * está corrompido ou passa de 40 megapixels.
   */
  process(content: Uint8Array): Promise<ProcessedProfilePhoto>;
}
