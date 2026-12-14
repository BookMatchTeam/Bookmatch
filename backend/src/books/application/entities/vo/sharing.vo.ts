import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';

/** Formas de compartilhamento, na ordem em que são sempre devolvidas. */
export const SHARE_TYPES = ['LOAN', 'TRADE', 'DONATION'] as const;

export type ShareType = (typeof SHARE_TYPES)[number];

/** Prazos de empréstimo aceitos, em dias (RN-04). */
export const LOAN_DAYS = [15, 21, 30] as const;

/**
 * Como o livro é compartilhado: de 1 a 3 formas sem repetição (RN-03) e o
 * prazo do empréstimo, obrigatório com `LOAN` e proibido sem ele (RN-04).
 */
export class Sharing {
  private constructor(
    readonly types: readonly ShareType[],
    readonly loanDays: number | null,
  ) {}

  static create(rawTypes: readonly string[], loanDays: number | null): Sharing {
    const unique = new Set(rawTypes);

    if (
      rawTypes.length === 0 ||
      unique.size !== rawTypes.length ||
      !rawTypes.every(isShareType)
    ) {
      throw new InvalidBookDataException(
        'Escolha de 1 a 3 formas de compartilhamento, sem repetir, entre LOAN, TRADE e DONATION.',
      );
    }

    const types = SHARE_TYPES.filter((type) => unique.has(type));
    const lends = unique.has('LOAN');

    if (lends && !(LOAN_DAYS as readonly number[]).includes(loanDays ?? NaN)) {
      throw new InvalidBookDataException(
        'O prazo do empréstimo deve ser de 15, 21 ou 30 dias.',
      );
    }

    if (!lends && loanDays !== null) {
      throw new InvalidBookDataException(
        'O prazo do empréstimo só vale para livros que aceitam empréstimo.',
      );
    }

    return new Sharing(types, loanDays);
  }
}

function isShareType(value: string): value is ShareType {
  return (SHARE_TYPES as readonly string[]).includes(value);
}
