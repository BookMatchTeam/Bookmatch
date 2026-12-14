import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';

const MAX_LENGTH = 200;

/** Título do livro, texto livre de 1 a 200 caracteres (RN-01). */
export class BookTitle {
  private constructor(readonly value: string) {}

  static create(raw: string): BookTitle {
    const value = raw.trim();
    const length = [...value].length;

    if (length < 1 || length > MAX_LENGTH) {
      throw new InvalidBookDataException(
        `O título deve ter entre 1 e ${MAX_LENGTH} caracteres.`,
      );
    }

    return new BookTitle(value);
  }
}
