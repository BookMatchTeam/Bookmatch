import { describe, expect, it } from 'vitest';

import { InMemoryProfilesDatabase } from '../../../testing/in-memory-profiles-database.js';
import { GetProfileUseCase } from './get-profile.use-case.js';

describe('GetProfileUseCase', () => {
  it('retorna perfil vazio para conta sem preenchimento', async () => {
    const gateway = new InMemoryProfilesDatabase();
    gateway.insertUser('ana');
    expect(
      await new GetProfileUseCase(gateway).execute({ userId: 'ana' }),
    ).toEqual({ bio: null, genres: [] });
  });

  it('recusa conta removida', async () => {
    await expect(
      new GetProfileUseCase(new InMemoryProfilesDatabase()).execute({
        userId: 'ausente',
      }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });
});
