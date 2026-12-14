import { InvalidBookDataException } from '../exceptions/invalid-book-data.exception.js';
import { BOOK_PHOTO_ROLES, type BookPhoto } from './book-photo.entity.js';
import type { BookAuthor } from './vo/book-author.vo.js';
import type { BookCondition } from './vo/book-condition.vo.js';
import type { BookTitle } from './vo/book-title.vo.js';
import type { Sharing } from './vo/sharing.vo.js';

/**
 * `AVAILABLE` na criação (RN-05). `PAUSED` ainda não tem ação que o grave:
 * entra com a spec de edição do livro. `LENT` é gravado pela aprovação em
 * `loans` (ADR-012).
 */
export type BookStatus = 'AVAILABLE' | 'PAUSED' | 'LENT';

export interface BookProps {
  readonly id: string;
  readonly ownerId: string;
  readonly title: BookTitle;
  readonly author: BookAuthor;
  readonly condition: BookCondition;
  readonly sharing: Sharing;
  readonly status: BookStatus;
  readonly photos: readonly BookPhoto[];
  readonly createdAt: Date;
}

/** Livro oferecido na estante de uma pessoa. */
export class Book {
  private readonly props: BookProps;

  private constructor(props: BookProps) {
    this.props = { ...props, photos: sortByRole(props.photos) };
  }

  /**
   * Publica o livro na estante do dono, disponível (RN-05), com a capa, as
   * páginas e, se houver, um detalhe: no máximo uma foto por papel (RN-06).
   */
  static publish(
    data: Omit<BookProps, 'status' | 'createdAt'> & { now: Date },
  ): Book {
    const roles = data.photos.map((photo) => photo.role);

    if (
      !roles.includes('COVER') ||
      !roles.includes('PAGES') ||
      new Set(roles).size !== roles.length
    ) {
      throw new InvalidBookDataException(
        'Envie a foto da capa e a das páginas, e no máximo uma foto de cada tipo.',
      );
    }

    const { now, ...props } = data;

    return new Book({ ...props, status: 'AVAILABLE', createdAt: now });
  }

  static restore(props: BookProps): Book {
    return new Book(props);
  }

  get id(): string {
    return this.props.id;
  }

  get ownerId(): string {
    return this.props.ownerId;
  }

  get title(): BookTitle {
    return this.props.title;
  }

  get author(): BookAuthor {
    return this.props.author;
  }

  get condition(): BookCondition {
    return this.props.condition;
  }

  get sharing(): Sharing {
    return this.props.sharing;
  }

  get status(): BookStatus {
    return this.props.status;
  }

  /** Fotos na ordem `COVER`, `PAGES`, `DETAIL` (RN-15). */
  get photos(): readonly BookPhoto[] {
    return this.props.photos;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}

function sortByRole(photos: readonly BookPhoto[]): readonly BookPhoto[] {
  return [...photos].sort(
    (a, b) =>
      BOOK_PHOTO_ROLES.indexOf(a.role) - BOOK_PHOTO_ROLES.indexOf(b.role),
  );
}
