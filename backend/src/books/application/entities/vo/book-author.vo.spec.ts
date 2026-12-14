import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';
import { BookAuthor } from './book-author.vo.js';

describe('BookAuthor', () => {
  it('remove os espaços das pontas (RN-01)', () => {
    expect(BookAuthor.create(' Mário de Andrade  ').value).toBe(
      'Mário de Andrade',
    );
  });

  it.each(['A', 'x'.repeat(150)])('aceita %j', (value) => {
    expect(BookAuthor.create(value).value).toBe(value);
  });

  it.each([
    ['vazio', ''],
    ['só com espaços', '  '],
    ['com 151 caracteres', 'x'.repeat(151)],
  ])('rejeita autor %s (CA-05)', (_, value) => {
    expect(() => BookAuthor.create(value)).toThrow(InvalidBookDataException);
  });
});
