import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import {
  FakeProfilePhotoProcessor,
  INVALID_PROFILE_PHOTO,
} from '../../../testing/fake-profile-photo-processor.js';
import { InMemoryProfilePhotoStorage } from '../../../testing/in-memory-profile-photo-storage.js';
import { InMemoryProfilesDatabase } from '../../../testing/in-memory-profiles-database.js';
import { AccountNotFoundException } from '../../exceptions/account-not-found.exception.js';
import { InvalidProfilePhotoRequestException } from '../../exceptions/invalid-profile-photo-request.exception.js';
import { InvalidProfilePhotoException } from '../../exceptions/invalid-profile-photo.exception.js';
import { ProfilePhotoTooLargeException } from '../../exceptions/profile-photo-too-large.exception.js';
import {
  ChangeProfilePhotoUseCase,
  MAX_PROFILE_PHOTO_BYTES,
} from './change-profile-photo.use-case.js';

const userId = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10';
const oldPhoto = '0193a3b2-9d10-7c2e-8f11-000000000001';
const newPhoto = '0193a3b2-9d10-7c2e-8f11-000000000002';
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const webp = new Uint8Array([...new TextEncoder().encode('webp:'), ...jpeg]);

function setup() {
  const database = new InMemoryProfilesDatabase();
  const storage = new InMemoryProfilePhotoStorage();
  database.insertUser(userId);
  const useCase = new ChangeProfilePhotoUseCase({
    gateway: database,
    photoProcessor: new FakeProfilePhotoProcessor(),
    photoStorage: storage,
    idGenerator: new FixedIdGenerator(newPhoto),
  });

  return { database, storage, useCase };
}

describe('ChangeProfilePhotoUseCase', () => {
  it('trata, grava a foto na pasta do usuário e a torna a atual (CA-01)', async () => {
    const { database, storage, useCase } = setup();

    await expect(useCase.execute({ userId, photo: jpeg })).resolves.toEqual({
      photoId: newPhoto,
    });

    expect(storage.files.get(`${userId}/${newPhoto}`)).toEqual(webp);
    expect(database.photos.get(userId)).toBe(newPhoto);
    expect(storage.discarded).toEqual([]);
  });

  it('apaga a foto anterior depois da troca (CA-07)', async () => {
    const { database, storage, useCase } = setup();
    database.insertUser(userId, oldPhoto);
    await storage.save(userId, oldPhoto, webp);

    await useCase.execute({ userId, photo: jpeg });

    expect(database.photos.get(userId)).toBe(newPhoto);
    expect(storage.has(userId, oldPhoto)).toBe(false);
    expect(storage.has(userId, newPhoto)).toBe(true);
    expect(storage.discarded).toEqual([{ userId, photoId: oldPhoto }]);
  });

  it('recusa a requisição sem foto (CA-06)', async () => {
    const { database, storage, useCase } = setup();

    await expect(useCase.execute({ userId, photo: undefined })).rejects.toThrow(
      InvalidProfilePhotoRequestException,
    );
    expect(storage.files.size).toBe(0);
    expect(database.photos.get(userId)).toBeNull();
  });

  it('recusa um arquivo com mais de 10 MB (CA-05)', async () => {
    const { storage, useCase } = setup();

    await expect(
      useCase.execute({
        userId,
        photo: new Uint8Array(MAX_PROFILE_PHOTO_BYTES + 1),
      }),
    ).rejects.toThrow(ProfilePhotoTooLargeException);
    expect(storage.files.size).toBe(0);
  });

  it('não grava nada quando a foto é inválida (CA-04)', async () => {
    const { database, storage, useCase } = setup();

    await expect(
      useCase.execute({ userId, photo: INVALID_PROFILE_PHOTO }),
    ).rejects.toThrow(InvalidProfilePhotoException);
    expect(storage.files.size).toBe(0);
    expect(database.photos.get(userId)).toBeNull();
  });

  it('não troca a foto no banco quando a gravação no armazenamento falha (CA-09)', async () => {
    const { database, storage, useCase } = setup();
    database.insertUser(userId, oldPhoto);
    storage.failNextSave();

    await expect(useCase.execute({ userId, photo: jpeg })).rejects.toThrow(
      'falha simulada no armazenamento',
    );
    expect(database.photos.get(userId)).toBe(oldPhoto);
    expect(storage.discarded).toEqual([]);
  });

  it('apaga a foto nova quando a troca no banco falha (CA-10)', async () => {
    const { database, storage, useCase } = setup();
    database.insertUser(userId, oldPhoto);
    await storage.save(userId, oldPhoto, webp);
    database.failNextReplace();

    await expect(useCase.execute({ userId, photo: jpeg })).rejects.toThrow(
      'falha simulada no banco',
    );
    expect(storage.has(userId, newPhoto)).toBe(false);
    expect(storage.has(userId, oldPhoto)).toBe(true);
    expect(storage.discarded).toEqual([{ userId, photoId: newPhoto }]);
  });

  it('recusa a conta que não existe mais e não deixa a foto gravada (CA-12)', async () => {
    const { database, storage, useCase } = setup();
    database.photos.clear();

    await expect(useCase.execute({ userId, photo: jpeg })).rejects.toThrow(
      AccountNotFoundException,
    );
    expect(storage.files.size).toBe(0);
  });
});
