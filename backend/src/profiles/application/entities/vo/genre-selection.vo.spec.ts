import { describe, expect, it } from 'vitest';

import { GenreSelection } from './genre-selection.vo.js';

describe('GenreSelection', () => {
  it('aceita de zero a cinco gêneros', () => {
    expect(GenreSelection.create([]).ids).toEqual([]);
    expect(GenreSelection.create(['a', 'b', 'c', 'd', 'e']).ids).toHaveLength(
      5,
    );
  });
  it.each([
    ['a', 'a'],
    ['a', 'b', 'c', 'd', 'e', 'f'],
  ])('recusa repetidos e mais de cinco', (...ids) => {
    expect(() => GenreSelection.create(ids)).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });

  it('não mantém uma referência mutável à lista recebida', () => {
    const ids = ['a'];
    const selection = GenreSelection.create(ids);
    ids.push('b');
    expect(selection.ids).toEqual(['a']);
  });
});
