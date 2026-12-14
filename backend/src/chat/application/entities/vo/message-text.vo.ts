import { InvalidMessageTextException } from '../../exceptions/chat.exception.js';

export class MessageText {
  private constructor(readonly value: string) {}
  static create(raw: string): MessageText {
    const value = raw.trim();
    const length = [...value].length;
    if (length < 1 || length > 1000) throw new InvalidMessageTextException();
    return new MessageText(value);
  }
}
