import { describe, expect, it } from 'vitest';

import { InMemoryAuthDatabase } from '../../../testing/in-memory-auth-database.js';
import { ChangeNameUseCase } from './change-name.use-case.js';

describe('ChangeNameUseCase', () => {
  function setup() {
    const gateway = new InMemoryAuthDatabase();
    gateway.insertUser({
      id: 'ana',
      email: 'ana@example.com',
      status: 'ACTIVE',
      googleSubject: 'google-ana',
      passwordHash: null,
    });

    return { gateway, useCase: new ChangeNameUseCase(gateway) };
  }

  it('troca o nome de uma conta Google e devolve a sessão', async () => {
    const { gateway, useCase } = setup();
    const result = await useCase.execute({
      userId: 'ana',
      name: '  Ana Lima  ',
    });
    expect(result).toMatchObject({
      name: 'Ana Lima',
      profilePromptPending: true,
    });
    expect((await gateway.findUserById('ana'))?.name.value).toBe('Ana Lima');
  });
  it.each([' A ', 'a'.repeat(101)])(
    'recusa nome inválido sem gravar',
    async (name) => {
      const { gateway, useCase } = setup();
      await expect(
        useCase.execute({ userId: 'ana', name }),
      ).rejects.toMatchObject({ code: 'INVALID_NAME' });
      expect((await gateway.findUserById('ana'))?.name.value).toBe('Ana Souza');
    },
  );

  it('recusa conta que não existe', async () => {
    await expect(
      setup().useCase.execute({ userId: 'outra', name: 'Ana Lima' }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });
});
