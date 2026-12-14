import { Logger } from '@nestjs/common';
import sharp from 'sharp';
import { MAX_PHOTO_BYTES } from '../../src/books/application/usecases/create-book/create-book.use-case.js';
import {
  createBooksTestApp,
  multipart,
  type BooksTestApp,
  type MultipartPart,
} from '../support/books-test-app.js';
import { webClientHeaders } from '../support/test-app.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function jpeg(width = 800, height = 600): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: '#7a4f2b' },
  })
    .jpeg()
    .toBuffer();
}

describe('POST /api/books (e2e)', () => {
  let testApp: BooksTestApp;
  let cover: Buffer;
  let pages: Buffer;

  beforeAll(async () => {
    cover = await jpeg(1200, 1600);
    pages = await sharp({
      create: { width: 1600, height: 1200, channels: 3, background: '#fff' },
    })
      .png()
      .toBuffer();
  });

  beforeEach(async () => {
    testApp = await createBooksTestApp();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await testApp.app.close();
  });

  const textFields: MultipartPart[] = [
    ['title', 'Macunaíma'],
    ['author', 'Mário de Andrade'],
    ['condition', 'GOOD'],
    ['shareTypes', 'LOAN'],
    ['shareTypes', 'TRADE'],
    ['loanDays', '21'],
  ];
  const photoFields = (): MultipartPart[] => [
    ['cover', cover, 'cover.jpg'],
    ['pages', pages, 'pages.png', 'image/png'],
  ];

  async function post(
    parts: readonly MultipartPart[],
    headers: Record<string, string> = webClientHeaders,
    userId: string | null = 'user-1',
  ) {
    const { payload, contentType } = await multipart(parts);

    return testApp.request({
      method: 'POST',
      url: '/api/books',
      headers: {
        ...headers,
        'content-type': contentType,
        ...(userId ? { cookie: await testApp.sessionCookie(userId) } : {}),
      },
      payload,
    });
  }

  function expectNothingStored() {
    expect(testApp.database.records).toHaveLength(0);
    expect(testApp.storage.files.size).toBe(0);
  }

  it('publica o livro com as fotos em WebP (CA-01, CA-15)', async () => {
    const response = await post([...textFields, ...photoFields()]);

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body).toEqual({
      id: expect.stringMatching(UUID),
      title: 'Macunaíma',
      author: 'Mário de Andrade',
      condition: 'GOOD',
      shareTypes: ['LOAN', 'TRADE'],
      loanDays: 21,
      status: 'AVAILABLE',
      photos: [
        {
          id: expect.stringMatching(UUID),
          role: 'COVER',
          width: 1200,
          height: 1600,
          url: expect.any(String),
        },
        {
          id: expect.stringMatching(UUID),
          role: 'PAGES',
          width: 1600,
          height: 1200,
          url: expect.any(String),
        },
      ],
      createdAt: expect.any(String),
    });
    for (const photo of body.photos) {
      expect(photo.url).toBe(`/api/books/${body.id}/photos/${photo.id}`);
      const stored = await testApp.storage.read(body.id, photo.id);
      expect((await sharp(stored!).metadata()).format).toBe('webp');
    }
    expect(testApp.database.records[0].book.ownerId).toBe('user-1');
  });

  it('publica com detalhe e sem empréstimo (CA-03, CA-09)', async () => {
    const response = await post([
      ['title', 'Dom Casmurro'],
      ['author', 'Machado de Assis'],
      ['condition', 'ANNOTATED'],
      ['shareTypes', 'DONATION'],
      ['detail', await jpeg(), 'detail.jpg'],
      ...photoFields(),
    ]);

    expect(response.statusCode).toBe(201);
    expect(response.json().loanDays).toBeNull();
    expect(response.json().shareTypes).toEqual(['DONATION']);
    expect(
      response.json().photos.map((photo: { role: string }) => photo.role),
    ).toEqual(['COVER', 'PAGES', 'DETAIL']);
  });

  it('registra book_created sem título nem autor (CA-21)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log');

    const response = await post([...textFields, ...photoFields()]);

    expect(log).toHaveBeenCalledWith({
      event: 'book_created',
      bookId: response.json().id,
      ownerId: 'user-1',
      photoCount: 2,
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain('Macunaíma');
  });

  it.each<[string, MultipartPart[]]>([
    [
      'título só com espaços (CA-05)',
      [['title', '   '], ...textFields.slice(1)],
    ],
    [
      'conservação NEW (CA-06)',
      [
        ...textFields.filter(([name]) => name !== 'condition'),
        ['condition', 'NEW'],
      ],
    ],
    ['LOAN repetido (CA-07)', [...textFields, ['shareTypes', 'LOAN']]],
    [
      'TRADE com prazo (CA-08)',
      [
        ['title', 'Macunaíma'],
        ['author', 'Mário de Andrade'],
        ['condition', 'GOOD'],
        ['shareTypes', 'TRADE'],
        ['loanDays', '21'],
      ],
    ],
    [
      'prazo que não é número (CA-08)',
      [
        ...textFields.filter(([name]) => name !== 'loanDays'),
        ['loanDays', 'abc'],
      ],
    ],
    ['sem título', textFields.slice(1)],
    ['campo de texto desconhecido', [...textFields, ['owner', 'user-2']]],
  ])('recusa %s com 422 VALIDATION_ERROR', async (_, fields) => {
    const response = await post([...fields, ...photoFields()]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expectNothingStored();
  });

  it('recusa sem a foto das páginas (CA-10)', async () => {
    const response = await post([...textFields, ['cover', cover, 'cover.jpg']]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expectNothingStored();
  });

  it.each<[string, () => MultipartPart[]]>([
    [
      'dois arquivos em cover (CA-11)',
      () => [...photoFields(), ['cover', cover, 'outra.jpg']],
    ],
    [
      'arquivo no campo extra (CA-11)',
      () => [...photoFields(), ['extra', cover, 'extra.jpg']],
    ],
    [
      'quatro arquivos (CA-24)',
      () => [
        ...photoFields(),
        ['detail', cover, 'detail.jpg'],
        ['detail', cover, 'detail2.jpg'],
      ],
    ],
  ])('recusa %s com 422 VALIDATION_ERROR', async (_, files) => {
    const response = await post([...textFields, ...files()]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expectNothingStored();
  });

  it('recusa um campo de texto com 2 KB, sem tratar foto (CA-24)', async () => {
    const response = await post([
      ['title', 'x'.repeat(2048)],
      ...textFields.slice(1),
      ...photoFields(),
    ]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expectNothingStored();
  });

  it('recusa mais de 10 campos de texto (RN-20)', async () => {
    const response = await post([
      ...textFields,
      ...Array.from({ length: 5 }, (): MultipartPart => ['shareTypes', 'LOAN']),
      ...photoFields(),
    ]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
  });

  it('recusa um arquivo com 10 MB + 1 byte com 413 PHOTO_TOO_LARGE (CA-12)', async () => {
    const response = await post([
      ...textFields,
      ['cover', new Uint8Array(MAX_PHOTO_BYTES + 1), 'cover.jpg'],
      ['pages', pages, 'pages.png'],
    ]);

    expect(response.statusCode).toBe(413);
    expect(response.json()).toEqual({
      statusCode: 413,
      code: 'PHOTO_TOO_LARGE',
      message: 'Cada foto pode ter no máximo 10 MB.',
    });
    expectNothingStored();
  });

  it('recusa um PDF enviado como JPEG com 422 INVALID_PHOTO (CA-13)', async () => {
    const pdf = new TextEncoder().encode('%PDF-1.7\n1 0 obj << >> endobj\n');

    const response = await post([
      ...textFields,
      ['cover', pdf, 'cover.jpg', 'image/jpeg'],
      ['pages', pages, 'pages.png'],
    ]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('INVALID_PHOTO');
    expectNothingStored();
  });

  it('recusa um JPEG truncado com 422 INVALID_PHOTO (CA-14)', async () => {
    const response = await post([
      ...textFields,
      ['cover', cover.subarray(0, cover.length / 2), 'cover.jpg'],
      ['pages', pages, 'pages.png'],
    ]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('INVALID_PHOTO');
    expectNothingStored();
  });

  it('apaga as fotos e responde 500 quando o armazenamento falha (CA-18)', async () => {
    testApp.storage.failOnSave(2);

    const response = await post([...textFields, ...photoFields()]);

    expect(response.statusCode).toBe(500);
    expect(response.json().code).toBe('INTERNAL_ERROR');
    expectNothingStored();
  });

  it('apaga as fotos e responde 500 quando o banco falha (CA-19)', async () => {
    testApp.database.failOnNextCreate();

    const response = await post([...textFields, ...photoFields()]);

    expect(response.statusCode).toBe(500);
    expect(response.json().code).toBe('INTERNAL_ERROR');
    expectNothingStored();
  });

  it('exige sessão (CA-22)', async () => {
    const response = await post(
      [...textFields, ...photoFields()],
      webClientHeaders,
      null,
    );

    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe('UNAUTHENTICATED');
    expectNothingStored();
  });

  it('exige o header X-BookMatch-Client (CA-23)', async () => {
    const response = await post([...textFields, ...photoFields()], {
      origin: webClientHeaders.origin,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().code).toBe('CSRF_CHECK_FAILED');
    expectNothingStored();
  });
});
