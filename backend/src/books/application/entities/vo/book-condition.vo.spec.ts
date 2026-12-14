import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';
import { BookCondition } from './book-condition.vo.js';

describe('BookCondition', () => {
  it.each(['LIKE_NEW', 'GOOD', 'WORN', 'ANNOTATED'])(
    'aceita %s (RN-02)',
    (value) => {
      expect(BookCondition.create(value).value).toBe(value);
    },
  );

  it.each(['NEW', 'good', ''])('rejeita %j (CA-06)', (value) => {
    expect(() => BookCondition.create(value)).toThrow(InvalidBookDataException);
  });
});
