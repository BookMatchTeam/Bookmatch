import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';
import { Sharing } from './sharing.vo.js';

describe('Sharing', () => {
  it('ordena as formas como LOAN, TRADE, DONATION e guarda o prazo (RN-03, RN-04)', () => {
    const sharing = Sharing.create(['DONATION', 'LOAN', 'TRADE'], 21);

    expect(sharing.types).toEqual(['LOAN', 'TRADE', 'DONATION']);
    expect(sharing.loanDays).toBe(21);
  });

  it.each([15, 21, 30])('aceita prazo de %i dias com LOAN', (days) => {
    expect(Sharing.create(['LOAN'], days).loanDays).toBe(days);
  });

  it('aceita formas sem LOAN e sem prazo (CA-09)', () => {
    const sharing = Sharing.create(['TRADE', 'DONATION'], null);

    expect(sharing.types).toEqual(['TRADE', 'DONATION']);
    expect(sharing.loanDays).toBeNull();
  });

  it.each([
    ['nenhuma forma', [], null],
    ['forma desconhecida', ['RENT'], null],
    ['forma repetida', ['LOAN', 'LOAN'], 21],
    ['mais de 3 formas', ['LOAN', 'TRADE', 'DONATION', 'LOAN'], 21],
  ])('rejeita %s (CA-07)', (_, types, days) => {
    expect(() => Sharing.create(types, days)).toThrow(InvalidBookDataException);
  });

  it.each([
    ['LOAN sem prazo', ['LOAN'], null],
    ['prazo de 20 dias', ['LOAN'], 20],
    ['prazo sem LOAN', ['TRADE'], 21],
  ])('rejeita %s (CA-08)', (_, types, days) => {
    expect(() => Sharing.create(types, days)).toThrow(InvalidBookDataException);
  });
});
