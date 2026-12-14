import { describe, expect, it } from 'vitest';

import { InMemoryProfilesDatabase } from '../../../testing/in-memory-profiles-database.js';
import { UpdateProfileUseCase } from './update-profile.use-case.js';

describe('UpdateProfileUseCase', () => {
  function setup() {
    const gateway = new InMemoryProfilesDatabase();
    gateway.insertUser('ana');
    gateway.genres.push(
      { id: 'poesia', name: 'Poesia' },
      { id: 'classicos', name: 'Clássicos' },
    );

    return { gateway, useCase: new UpdateProfileUseCase(gateway) };
  }

  it('substitui bio e gêneros e retorna em ordem alfabética', async () => {
    const { gateway, useCase } = setup();
    const result = await useCase.execute({
      userId: 'ana',
      bio: '  Leio\nsempre  ',
      genreIds: ['poesia', 'classicos'],
    });
    expect(result).toEqual({
      bio: 'Leio\nsempre',
      genres: [
        { id: 'classicos', name: 'Clássicos' },
        { id: 'poesia', name: 'Poesia' },
      ],
    });
    expect(await gateway.findProfile('ana')).toEqual(result);
    expect(
      await useCase.execute({ userId: 'ana', bio: ' ', genreIds: [] }),
    ).toEqual({ bio: null, genres: [] });
  });

  it('não muda o texto nem os gêneros se um gênero não existir', async () => {
    const { gateway, useCase } = setup();
    await useCase.execute({
      userId: 'ana',
      bio: 'antes',
      genreIds: ['poesia'],
    });
    await expect(
      useCase.execute({
        userId: 'ana',
        bio: 'depois',
        genreIds: ['inexistente'],
      }),
    ).rejects.toMatchObject({ code: 'GENRE_NOT_FOUND' });
    expect(await gateway.findProfile('ana')).toEqual({
      bio: 'antes',
      genres: [{ id: 'poesia', name: 'Poesia' }],
    });
  });

  it('recusa conta que não existe', async () => {
    await expect(
      setup().useCase.execute({ userId: 'outra', bio: null, genreIds: [] }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });
});
