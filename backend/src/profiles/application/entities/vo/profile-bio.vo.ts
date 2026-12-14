import { InvalidProfileException } from '../../exceptions/invalid-profile.exception.js';

export class ProfileBio {
  private constructor(readonly value: string | null) {}

  static create(value: string | null): ProfileBio {
    const text = value?.trim() || null;
    if (text !== null && [...text].length > 300)
      throw new InvalidProfileException(
        'Sobre mim deve ter até 300 caracteres.',
      );

    return new ProfileBio(text);
  }
}
