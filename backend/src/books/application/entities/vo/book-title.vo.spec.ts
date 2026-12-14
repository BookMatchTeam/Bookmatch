import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';
import { BookTitle } from './book-title.vo.js';

describe('BookTitle', () => {
  it('remove os espaços das pontas (RN-01)', () => {
    expect(BookTitle.create('  Macunaíma ').value).toBe('Macunaíma');
  });

  it.each(['A', 'x'.repeat(200), '😀'.repeat(200)])('aceita %j', (value) => {
    expect(BookTitle.create(value).value).toBe(value);
  });

  it.each([
    ['vazio', ''],
    ['só com espaços', '   '],
    ['com 201 caracteres', 'x'.repeat(201)],
  ])('rejeita título %s (CA-05)', (_, value) => {
    expect(() => BookTitle.create(value)).toThrow(InvalidBookDataException);
  });
});
