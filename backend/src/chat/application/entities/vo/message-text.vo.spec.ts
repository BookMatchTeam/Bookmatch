import { describe, expect, it } from 'vitest';
import { MessageText } from './message-text.vo.js';

describe('MessageText', () => {
  it('remove espaços nas pontas e preserva o conteúdo', () => {
    expect(MessageText.create('  Oi\n Bia  ').value).toBe('Oi\n Bia');
  });
  it('aceita mil code points, inclusive emojis', () => {
    expect(MessageText.create('😀'.repeat(1000)).value).toBe('😀'.repeat(1000));
  });
  it.each(['', ' \n ', 'a'.repeat(1001), '😀'.repeat(1001)])(
    'recusa texto fora do limite',
    (text) => {
      expect(() => MessageText.create(text)).toThrow(
        expect.objectContaining({ code: 'INVALID_MESSAGE_TEXT' }),
      );
    },
  );
});
