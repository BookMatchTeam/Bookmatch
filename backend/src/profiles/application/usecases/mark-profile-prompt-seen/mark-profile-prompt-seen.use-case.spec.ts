import { describe, expect, it } from 'vitest';

import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { InMemoryProfilesDatabase } from '../../../testing/in-memory-profiles-database.js';
import { MarkProfilePromptSeenUseCase } from './mark-profile-prompt-seen.use-case.js';

describe('MarkProfilePromptSeenUseCase', () => {
  it('preserva a primeira data ao receber o aviso novamente', async () => {
    const gateway = new InMemoryProfilesDatabase();
    gateway.insertUser('ana');
    const now = new Date('2026-12-14T12:00:00Z');
    const clock = new FixedClock(now);
    const useCase = new MarkProfilePromptSeenUseCase(gateway, clock);
    await useCase.execute({ userId: 'ana' });
    clock.advance({ minutes: 1 });
    await useCase.execute({ userId: 'ana' });
    expect(gateway.promptSeenAt.get('ana')).toEqual(now);
  });

  it('recusa conta removida', async () => {
    const useCase = new MarkProfilePromptSeenUseCase(
      new InMemoryProfilesDatabase(),
      new FixedClock(new Date('2026-12-14')),
    );
    await expect(useCase.execute({ userId: 'ausente' })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
  });
});
