import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';

const MAX_LENGTH = 150;

/** Autor do livro, texto livre de 1 a 150 caracteres (RN-01). */
export class BookAuthor {
  private constructor(readonly value: string) {}

  static create(raw: string): BookAuthor {
    const value = raw.trim();
    const length = [...value].length;

    if (length < 1 || length > MAX_LENGTH) {
      throw new InvalidBookDataException(
        `O autor deve ter entre 1 e ${MAX_LENGTH} caracteres.`,
      );
    }

    return new BookAuthor(value);
  }
}
