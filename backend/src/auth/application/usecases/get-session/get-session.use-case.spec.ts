import { InMemoryAuthDatabase } from '../../../testing/in-memory-auth-database.js';
import { UnauthenticatedException } from '../../exceptions/unauthenticated.exception.js';
import { GetSessionUseCase } from './get-session.use-case.js';

function setup() {
  const database = new InMemoryAuthDatabase();
  const useCase = new GetSessionUseCase({ gateway: database });

  return { database, useCase };
}

describe('GetSessionUseCase', () => {
  it('devolve os dados públicos da conta ativa (CA-16)', async () => {
    const { database, useCase } = setup();
    database.insertUser({
      id: 'user-1',
      email: 'ana@exemplo.com',
      status: 'ACTIVE',
    });

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toEqual({
      id: 'user-1',
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      city: { id: 3550308, name: 'São Paulo', uf: 'SP' },
      profilePhotoId: null,
      profilePromptPending: true,
    });
  });

  it('devolve o id da foto de perfil atual (foto-perfil CA-17)', async () => {
    const { database, useCase } = setup();
    database.insertUser({
      id: 'user-1',
      email: 'ana@exemplo.com',
      status: 'ACTIVE',
      profilePhotoId: 'photo-1',
    });

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toMatchObject({
      profilePhotoId: 'photo-1',
    });
  });

  it('recusa a sessão de um usuário que não existe (RN-14)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute({ userId: 'ausente' })).rejects.toThrow(
      UnauthenticatedException,
    );
  });

  it('recusa a sessão de uma conta que não está ativa (RN-14)', async () => {
    const { database, useCase } = setup();
    database.insertUser({
      id: 'user-1',
      email: 'ana@exemplo.com',
      status: 'PENDING_VERIFICATION',
    });

    await expect(useCase.execute({ userId: 'user-1' })).rejects.toThrow(
      UnauthenticatedException,
    );
  });
});
