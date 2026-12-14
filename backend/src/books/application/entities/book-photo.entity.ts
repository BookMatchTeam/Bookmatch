/** Papel da foto no livro: o campo em que ela chegou (RN-06). */
export const BOOK_PHOTO_ROLES = ['COVER', 'PAGES', 'DETAIL'] as const;

export type BookPhotoRole = (typeof BOOK_PHOTO_ROLES)[number];

export interface BookPhotoProps {
  readonly id: string;
  readonly role: BookPhotoRole;
  /** Medidas do WebP gravado, depois do tratamento (RN-09). */
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly createdAt: Date;
}

/**
 * Foto de um livro. O arquivo fica no armazenamento, na chave montada a
 * partir do id do livro e do id da foto (RN-10). O conteúdo nunca muda
 * depois de gravado (RN-16).
 */
export class BookPhoto {
  private constructor(private readonly props: BookPhotoProps) {}

  static create(
    data: Omit<BookPhotoProps, 'createdAt'> & { now: Date },
  ): BookPhoto {
    const { now, ...props } = data;

    return new BookPhoto({ ...props, createdAt: now });
  }

  static restore(props: BookPhotoProps): BookPhoto {
    return new BookPhoto(props);
  }

  get id(): string {
    return this.props.id;
  }

  get role(): BookPhotoRole {
    return this.props.role;
  }

  get width(): number {
    return this.props.width;
  }

  get height(): number {
    return this.props.height;
  }

  get sizeBytes(): number {
    return this.props.sizeBytes;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
