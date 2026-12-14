import { InvalidFeedCursorException } from '../../exceptions/invalid-feed-cursor.exception.js';
import { FeedCursor } from './feed-cursor.vo.js';

const createdAt = new Date('2026-12-14T15:30:00.123Z');
const bookId = '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90';

function encode(text: string): string {
  return Buffer.from(text).toString('base64url');
}

describe('FeedCursor', () => {
  it('aponta para o último livro da página e volta igual depois de lido (RN-07)', () => {
    const cursor = FeedCursor.after({ createdAt, bookId });

    const decoded = FeedCursor.decode(cursor.encode());

    expect(decoded.position).toEqual({ createdAt, bookId });
  });

  it('é um texto opaco, seguro para a URL (RN-08)', () => {
    const text = FeedCursor.after({ createdAt, bookId }).encode();

    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(text).not.toContain(bookId);
  });

  it.each([
    ['vazio', ''],
    ['fora do base64url', 'abc+/='],
    ['sem separador', encode(`2026-12-14T15:30:00.123Z${bookId}`)],
    ['com data inválida', encode(`2026-13-40T99:00:00.000Z|${bookId}`)],
    ['com data em outro formato', encode(`2026-12-14|${bookId}`)],
    ['com id vazio', encode('2026-12-14T15:30:00.123Z|')],
    ['com id fora do formato', encode('2026-12-14T15:30:00.123Z|livro 1;')],
    ['com partes a mais', encode(`2026-12-14T15:30:00.123Z|${bookId}|x`)],
    ['abc', 'abc'],
  ])('recusa o cursor %s (RN-08, CA-11)', (_, text) => {
    expect(() => FeedCursor.decode(text)).toThrow(InvalidFeedCursorException);
  });
});
