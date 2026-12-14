import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';

export const BOOK_CONDITIONS = [
  'LIKE_NEW',
  'GOOD',
  'WORN',
  'ANNOTATED',
] as const;

export type BookConditionValue = (typeof BOOK_CONDITIONS)[number];

/** Estado de conservação do livro (RN-02). */
export class BookCondition {
  private constructor(readonly value: BookConditionValue) {}

  static create(raw: string): BookCondition {
    if (!isBookCondition(raw)) {
      throw new InvalidBookDataException(
        'O estado de conservação deve ser LIKE_NEW, GOOD, WORN ou ANNOTATED.',
      );
    }

    return new BookCondition(raw);
  }
}

function isBookCondition(value: string): value is BookConditionValue {
  return (BOOK_CONDITIONS as readonly string[]).includes(value);
}
