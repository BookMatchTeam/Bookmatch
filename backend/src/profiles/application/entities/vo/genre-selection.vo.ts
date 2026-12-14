import { InvalidProfileException } from '../../exceptions/invalid-profile.exception.js';

export class GenreSelection {
  private constructor(readonly ids: readonly string[]) {}

  static create(ids: readonly string[]): GenreSelection {
    if (ids.length > 5 || new Set(ids).size !== ids.length)
      throw new InvalidProfileException('Escolha até 5 gêneros, sem repetir.');

    return new GenreSelection(Object.freeze([...ids]));
  }
}
