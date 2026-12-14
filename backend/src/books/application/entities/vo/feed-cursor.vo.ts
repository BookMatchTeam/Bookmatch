import { InvalidFeedCursorException } from '../../exceptions/invalid-feed-cursor.exception.js';

/** Livro em que uma página do feed termina, na ordem da RN-05. */
export interface FeedPosition {
  readonly createdAt: Date;
  readonly bookId: string;
}

const SEPARATOR = '|';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const BOOK_ID = /^[0-9a-z-]{1,36}$/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/**
 * Cursor das páginas do feed (RN-07, RN-08): aponta para o último livro da
 * página. Para o frontend é um texto opaco, em base64url.
 */
export class FeedCursor {
  private constructor(readonly position: FeedPosition) {}

  static after(position: FeedPosition): FeedCursor {
    return new FeedCursor(position);
  }

  /** Lê o texto devolvido em `nextCursor`. Fora do formato: RN-08. */
  static decode(text: string): FeedCursor {
    if (!BASE64URL.test(text)) {
      throw new InvalidFeedCursorException();
    }

    const parts = Buffer.from(text, 'base64url')
      .toString('utf8')
      .split(SEPARATOR);

    if (parts.length !== 2) {
      throw new InvalidFeedCursorException();
    }

    const [isoDate, bookId] = parts;
    const createdAt = new Date(isoDate);

    if (
      !ISO_DATE.test(isoDate) ||
      Number.isNaN(createdAt.getTime()) ||
      createdAt.toISOString() !== isoDate ||
      !BOOK_ID.test(bookId)
    ) {
      throw new InvalidFeedCursorException();
    }

    return new FeedCursor({ createdAt, bookId });
  }

  encode(): string {
    const { createdAt, bookId } = this.position;

    return Buffer.from(
      `${createdAt.toISOString()}${SEPARATOR}${bookId}`,
    ).toString('base64url');
  }
}
