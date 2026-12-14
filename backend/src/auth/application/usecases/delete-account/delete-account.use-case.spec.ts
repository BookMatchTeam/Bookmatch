import { describe, expect, it } from 'vitest';

import { InMemoryAccountFilesStorage } from '../../../testing/in-memory-account-files-storage.js';
import { InMemoryAuthDatabase } from '../../../testing/in-memory-auth-database.js';
import { DeleteAccountUseCase } from './delete-account.use-case.js';

describe('DeleteAccountUseCase', () => {
  function setup() {
    const database = new InMemoryAuthDatabase();
    const storage = new InMemoryAccountFilesStorage();
    database.insertUser({
      id: 'ana',
      email: 'ana@example.com',
      status: 'ACTIVE',
    });
    database.insertUser({
      id: 'bia',
      email: 'bia@example.com',
      status: 'ACTIVE',
      passwordHash: null,
      googleSubject: 'google-bia',
    });
    database.insertVerificationCode({
      id: 'code-ana',
      userId: 'ana',
      codeHash: 'hash',
      createdAt: new Date('2026-11-16T09:00:00.000Z'),
    });
    database.books.push(
      { id: 'livro-ana-1', ownerId: 'ana' },
      { id: 'livro-ana-2', ownerId: 'ana' },
      { id: 'livro-bia', ownerId: 'bia' },
    );

    return {
      database,
      storage,
      useCase: new DeleteAccountUseCase(database, storage),
    };
  }

  it('apaga a conta com aceites, códigos e livros, sem tocar nas outras', async () => {
    const { database, useCase } = setup();

    await useCase.execute({ userId: 'ana' });

    expect(await database.findUserById('ana')).toBeNull();
    expect(database.termsAcceptances.map(({ userId }) => userId)).toEqual([
      'bia',
    ]);
    expect(database.codesOf('ana')).toEqual([]);
    expect(database.books).toEqual([{ id: 'livro-bia', ownerId: 'bia' }]);
    expect(await database.findUserById('bia')).not.toBeNull();
  });

  it('apaga os arquivos do usuário e dos livros dele', async () => {
    const { storage, useCase } = setup();

    await useCase.execute({ userId: 'ana' });

    expect(storage.discarded).toEqual([
      { userId: 'ana', bookIds: ['livro-ana-1', 'livro-ana-2'] },
    ]);
  });

  it('apaga uma conta criada pelo Google', async () => {
    const { database, useCase } = setup();

    await useCase.execute({ userId: 'bia' });

    expect(await database.findUserByGoogleSubject('google-bia')).toBeNull();
  });

  it('recusa uma conta que não existe mais, sem apagar arquivos', async () => {
    const { storage, useCase } = setup();

    await expect(useCase.execute({ userId: 'outra' })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    expect(storage.discarded).toEqual([]);
  });

  it('não apaga arquivos quando a exclusão no banco falha', async () => {
    const { database, storage, useCase } = setup();
    database.failNextWrite = true;

    await expect(useCase.execute({ userId: 'ana' })).rejects.toThrow(
      'Falha simulada',
    );
    expect(await database.findUserById('ana')).not.toBeNull();
    expect(storage.discarded).toEqual([]);
  });
});
