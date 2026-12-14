import { InMemoryProfilePhotoStorage } from '../../../testing/in-memory-profile-photo-storage.js';
import { InMemoryProfilesDatabase } from '../../../testing/in-memory-profiles-database.js';
import { ProfilePhotoNotFoundException } from '../../exceptions/profile-photo-not-found.exception.js';
import { GetProfilePhotoUseCase } from './get-profile-photo.use-case.js';

const userA = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10';
const userB = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f11';
const photoA = '0193a3b2-9d10-7c2e-8f11-000000000001';
const oldPhotoA = '0193a3b2-9d10-7c2e-8f11-000000000000';
const content = new Uint8Array([0x52, 0x49, 0x46, 0x46]);

async function setup() {
  const database = new InMemoryProfilesDatabase();
  const storage = new InMemoryProfilePhotoStorage();
  database.insertUser(userA, photoA);
  database.insertUser(userB);
  await storage.save(userA, photoA, content);
  await storage.save(userA, oldPhotoA, content);
  const useCase = new GetProfilePhotoUseCase({
    gateway: database,
    photoReader: storage,
  });

  return { storage, useCase };
}

describe('GetProfilePhotoUseCase', () => {
  it('devolve o arquivo da foto atual (CA-15)', async () => {
    const { useCase } = await setup();

    await expect(
      useCase.execute({ userId: userA, photoId: photoA }),
    ).resolves.toEqual({ content });
  });

  it.each([
    ['que não é a atual', userA, oldPhotoA],
    ['de outro usuário', userB, photoA],
    ['de usuário inexistente', '0193a3b2-7c4e-7a1d-9f00-000000000000', photoA],
    ['com id do usuário fora do formato', 'abc', photoA],
    ['com id da foto fora do formato', userA, 'abc'],
    ['com caminho no id', '../books', photoA],
  ])('recusa a foto %s (CA-16)', async (_, userId, photoId) => {
    const { useCase } = await setup();

    await expect(useCase.execute({ userId, photoId })).rejects.toThrow(
      ProfilePhotoNotFoundException,
    );
  });

  it('recusa a foto cujo arquivo não está no armazenamento (CA-16)', async () => {
    const { storage, useCase } = await setup();
    await storage.discard(userA, photoA);

    await expect(
      useCase.execute({ userId: userA, photoId: photoA }),
    ).rejects.toThrow(ProfilePhotoNotFoundException);
  });
});
