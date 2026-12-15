import { TradeException } from '../exceptions/trade.exception.js';

/** O que a curtida precisa saber do anúncio (contrato com `books`, ADR-016). */
export interface TradeBook {
  id: string;
  ownerId: string;
  status: string;
  deletedAt: Date | null;
  shareTypes: string[];
}
export type TradeLikeStatus = 'PENDING' | 'MATCHED' | 'DISMISSED';
export interface TradeLikeProps {
  id: string;
  bookId: string;
  likerId: string;
  status: TradeLikeStatus;
  matchedAt: Date | null;
  dismissedAt: Date | null;
  createdAt: Date;
}

/** Livro que ainda pode ser trocado (RN-02, RN-04, RN-08). */
function isTradeable(book: TradeBook): boolean {
  return (
    book.status === 'AVAILABLE' &&
    book.deletedAt === null &&
    book.shareTypes.includes('TRADE')
  );
}

export class TradeLike {
  private constructor(private props: TradeLikeProps) {}

  /** Curtida de troca de um livro de outra pessoa (RN-01 a RN-06). */
  static like(input: {
    id: string;
    likerId: string;
    book: TradeBook;
    now: Date;
  }): TradeLike {
    const { id, likerId, book, now } = input;
    if (book.deletedAt || book.status !== 'AVAILABLE')
      throw new TradeException('BOOK_NOT_AVAILABLE');
    if (book.ownerId === likerId)
      throw new TradeException('CANNOT_LIKE_OWN_BOOK');
    if (!book.shareTypes.includes('TRADE'))
      throw new TradeException('BOOK_NOT_FOR_TRADE');
    return new TradeLike({
      id,
      bookId: book.id,
      likerId,
      status: 'PENDING',
      matchedAt: null,
      dismissedAt: null,
      createdAt: now,
    });
  }

  static restore(props: TradeLikeProps): TradeLike {
    return new TradeLike({ ...props });
  }

  /**
   * Dá match com a curtida pendente que o dono do livro curtido fez em um
   * livro de troca de quem curte agora (RN-08, RN-09). As duas passam a
   * `MATCHED`; nada muda se a outra curtida não cumpre as regras.
   */
  matchWith(
    reciprocal: TradeLike,
    reciprocalBook: TradeBook,
    likedBookOwnerId: string,
    now: Date,
  ): void {
    const other = reciprocal.props;
    if (
      this.props.status !== 'PENDING' ||
      other.status !== 'PENDING' ||
      other.likerId !== likedBookOwnerId ||
      other.bookId !== reciprocalBook.id ||
      reciprocalBook.ownerId !== this.props.likerId ||
      !isTradeable(reciprocalBook)
    )
      throw new TradeException('TRADE_LIKE_NOT_FOUND');
    this.props = { ...this.props, status: 'MATCHED', matchedAt: now };
    reciprocal.props = { ...other, status: 'MATCHED', matchedAt: now };
  }

  /** O dono do livro dispensa a curtida pendente (RN-17). */
  dismiss(now: Date): void {
    if (this.props.status !== 'PENDING')
      throw new TradeException('TRADE_LIKE_NOT_FOUND');
    this.props = { ...this.props, status: 'DISMISSED', dismissedAt: now };
  }

  get snapshot(): TradeLikeProps {
    return { ...this.props };
  }
}
