import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import {
  FakePhotoProcessor,
  INVALID_PHOTO,
} from '../../../testing/fake-photo-processor.js';
import { InMemoryBookPhotoStorage } from '../../../testing/in-memory-book-photo-storage.js';
import { InMemoryBooksDatabase } from '../../../testing/in-memory-books-database.js';
import { InvalidBookDataException } from '../../exceptions/invalid-book-data.exception.js';
import { InvalidPhotoException } from '../../exceptions/invalid-photo.exception.js';
import { PhotoTooLargeException } from '../../exceptions/photo-too-large.exception.js';
import type { CreateBookInput } from './create-book.input.js';
import { CreateBookUseCase, MAX_PHOTO_BYTES } from './create-book.use-case.js';

const now = new Date('2026-12-14T15:30:00.000Z');
const cover = new Uint8Array([1, 1, 1]);
const pages = new Uint8Array([2, 2, 2]);
const detail = new Uint8Array([3, 3, 3]);

function setup() {
  const database = new InMemoryBooksDatabase();
  const storage = new InMemoryBookPhotoStorage();
  const processor = new FakePhotoProcessor();
  const useCase = new CreateBookUseCase({
    gateway: database,
    photoProcessor: processor,
    photoStorage: storage,
    idGenerator: new FixedIdGenerator(
      'book-1',
      'photo-1',
      'photo-2',
      'photo-3',
    ),
    clock: new FixedClock(now),
  });

  return { database, storage, processor, useCase };
}

function input(overrides: Partial<CreateBookInput> = {}): CreateBookInput {
  return {
    ownerId: 'user-1',
    title: 'Macunaíma',
    author: 'Mário de Andrade',
    condition: 'GOOD',
    shareTypes: ['TRADE', 'LOAN'],
    loanDays: 21,
    photos: { cover, pages },
    ...overrides,
  };
}

describe('CreateBookUseCase', () => {
  it('publica o livro com as fotos tratadas e gravadas (CA-01, CA-02)', async () => {
    const { database, storage, useCase } = setup();

    const output = await useCase.execute(input());

    expect(output).toEqual({
      id: 'book-1',
      title: 'Macunaíma',
      author: 'Mário de Andrade',
      condition: 'GOOD',
      shareTypes: ['LOAN', 'TRADE'],
      loanDays: 21,
      status: 'AVAILABLE',
      photos: [
        { id: 'photo-1', role: 'COVER', width: 1200, height: 1600 },
        { id: 'photo-2', role: 'PAGES', width: 1200, height: 1600 },
      ],
      createdAt: now,
    });
    const [stored] = await database.listBooksByOwner('user-1');
    expect(stored.id).toBe('book-1');
    expect(stored.ownerId).toBe('user-1');
    expect(stored.photos.map((photo) => photo.sizeBytes)).toEqual([8, 8]);
    expect(await storage.read('book-1', 'photo-1')).toEqual(
      new Uint8Array([...new TextEncoder().encode('webp:'), ...cover]),
    );
    expect(storage.has('book-1', 'photo-2')).toBe(true);
  });

  it('publica com capa, páginas e detalhe, nessa ordem (CA-03)', async () => {
    const { useCase } = setup();

    const output = await useCase.execute(
      input({ photos: { detail, pages, cover } }),
    );

    expect(output.photos.map((photo) => photo.role)).toEqual([
      'COVER',
      'PAGES',
      'DETAIL',
    ]);
  });

  it('grava título e autor sem os espaços das pontas (CA-04)', async () => {
    const { useCase } = setup();

    const output = await useCase.execute(
      input({ title: '  Macunaíma ', author: ' Mário de Andrade  ' }),
    );

    expect(output.title).toBe('Macunaíma');
    expect(output.author).toBe('Mário de Andrade');
  });

  it('publica sem empréstimo com loanDays null (CA-09)', async () => {
    const { useCase } = setup();

    const output = await useCase.execute(
      input({ shareTypes: ['TRADE', 'DONATION'], loanDays: null }),
    );

    expect(output.loanDays).toBeNull();
  });

  it.each<[string, Partial<CreateBookInput>]>([
    ['título vazio (CA-05)', { title: '  ' }],
    ['autor com 151 caracteres (CA-05)', { author: 'x'.repeat(151) }],
    ['conservação desconhecida (CA-06)', { condition: 'NEW' }],
    ['nenhuma forma (CA-07)', { shareTypes: [] }],
    ['LOAN sem prazo (CA-08)', { loanDays: null }],
    ['sem capa (CA-10)', { photos: { pages } }],
    ['sem páginas (CA-10)', { photos: { cover, detail } }],
  ])('recusa %s sem tratar nem gravar nada (RN-11)', async (_, overrides) => {
    const { database, storage, processor, useCase } = setup();

    await expect(useCase.execute(input(overrides))).rejects.toThrow(
      InvalidBookDataException,
    );
    expect(processor.processed).toHaveLength(0);
    expect(storage.files.size).toBe(0);
    expect(database.records).toHaveLength(0);
  });

  it('recusa um arquivo com mais de 10 MB sem tratar nada (CA-12)', async () => {
    const { database, storage, processor, useCase } = setup();
    const large = new Uint8Array(MAX_PHOTO_BYTES + 1);

    await expect(
      useCase.execute(input({ photos: { cover, pages: large } })),
    ).rejects.toThrow(PhotoTooLargeException);
    expect(processor.processed).toHaveLength(0);
    expect(storage.files.size).toBe(0);
    expect(database.records).toHaveLength(0);
  });

  it('aceita um arquivo com exatamente 10 MB (RN-07)', async () => {
    const { useCase } = setup();
    const limit = new Uint8Array(MAX_PHOTO_BYTES);

    await expect(
      useCase.execute(input({ photos: { cover: limit, pages } })),
    ).resolves.toMatchObject({ id: 'book-1' });
  });

  it('recusa uma foto inválida sem gravar nada (CA-13)', async () => {
    const { database, storage, useCase } = setup();

    await expect(
      useCase.execute(input({ photos: { cover, pages: INVALID_PHOTO } })),
    ).rejects.toThrow(InvalidPhotoException);
    expect(storage.files.size).toBe(0);
    expect(database.records).toHaveLength(0);
  });

  it('apaga as fotos gravadas e não grava o livro quando o armazenamento falha (CA-18)', async () => {
    const { database, storage, useCase } = setup();
    storage.failOnSave(2);

    await expect(useCase.execute(input())).rejects.toThrow(
      'falha simulada no armazenamento',
    );
    expect(storage.files.size).toBe(0);
    expect(storage.discarded).toEqual([
      { bookId: 'book-1', photoIds: ['photo-1', 'photo-2'] },
    ]);
    expect(database.records).toHaveLength(0);
  });

  it('apaga as fotos gravadas quando a transação do banco falha (CA-19)', async () => {
    const { database, storage, useCase } = setup();
    database.failOnNextCreate();

    await expect(
      useCase.execute(input({ photos: { cover, pages, detail } })),
    ).rejects.toThrow('falha simulada no banco');
    expect(storage.files.size).toBe(0);
    expect(storage.discarded).toEqual([
      { bookId: 'book-1', photoIds: ['photo-1', 'photo-2', 'photo-3'] },
    ]);
  });
});
