import { Logger } from '@nestjs/common';
import sharp from 'sharp';
import { multipart, type MultipartPart } from '../support/books-test-app.js';
import {
  createProfilesTestApp,
  type ProfilesTestApp,
} from '../support/profiles-test-app.js';
import { webClientHeaders } from '../support/test-app.js';

const userA = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10';
const userB = '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f11';
const oldPhoto = '0193a3b2-9d10-7c2e-8f11-000000000001';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function jpeg(width = 1200, height = 800) {
  return sharp({
    create: { width, height, channels: 3, background: '#7a4f2b' },
  })
    .jpeg()
    .toBuffer();
}

describe('PUT /api/me/profile-photo e GET /api/users/:userId/profile-photo/:photoId (e2e)', () => {
  let testApp: ProfilesTestApp;

  beforeEach(async () => {
    testApp = await createProfilesTestApp();
    testApp.database.insertUser(userA);
    testApp.database.insertUser(userB);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await testApp.app.close();
  });

  async function upload(
    parts: readonly MultipartPart[],
    {
      userId = userA as string | null,
      headers = webClientHeaders as Record<string, string>,
    } = {},
  ) {
    const { payload, contentType } = await multipart(parts);

    return testApp.request({
      method: 'PUT',
      url: '/api/me/profile-photo',
      headers: {
        ...headers,
        'content-type': contentType,
        ...(userId ? { cookie: await testApp.sessionCookie(userId) } : {}),
      },
      payload,
    });
  }

  async function get(url: string, userId: string | null = userB) {
    return testApp.request({
      method: 'GET',
      url,
      headers: userId ? { cookie: await testApp.sessionCookie(userId) } : {},
    });
  }

  it('grava a foto tratada e a entrega a outro usuário com sessão (CA-01, CA-11, CA-15)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log');

    const response = await upload([['photo', await jpeg(), 'eu.jpg']]);

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const { photoUrl } = response.json();
    const photoId = testApp.database.photos.get(userA)!;
    expect(photoId).toMatch(UUID);
    expect(photoUrl).toBe(`/api/users/${userA}/profile-photo/${photoId}`);
    expect(log).toHaveBeenCalledWith({
      event: 'profile_photo_changed',
      userId: userA,
      photoId,
    });

    const photo = await get(photoUrl);

    expect(photo.statusCode).toBe(200);
    expect(photo.headers['content-type']).toBe('image/webp');
    expect(photo.headers['cache-control']).toBe(
      'private, max-age=31536000, immutable',
    );
    const metadata = await sharp(photo.rawPayload).metadata();
    expect(metadata.format).toBe('webp');
    expect([metadata.width, metadata.height]).toEqual([512, 512]);
  });

  it('troca a foto, apaga a anterior e o endereço antigo responde 404 (CA-07)', async () => {
    const first = (await upload([['photo', await jpeg(), 'a.jpg']])).json();
    const second = await upload([['photo', await jpeg(600, 900), 'b.jpg']]);

    expect(second.statusCode).toBe(200);
    expect(second.json().photoUrl).not.toBe(first.photoUrl);
    expect(testApp.storage.files.size).toBe(1);
    expect((await get(first.photoUrl)).json().code).toBe(
      'PROFILE_PHOTO_NOT_FOUND',
    );
    expect((await get(second.json().photoUrl)).statusCode).toBe(200);
  });

  it.each([
    ['um texto com nome .jpg', new TextEncoder().encode('não sou foto')],
    ['um GIF', null],
  ])('recusa %s com INVALID_PHOTO (CA-04)', async (_, content) => {
    const file =
      content ??
      (await sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      })
        .gif()
        .toBuffer());

    const response = await upload([['photo', file, 'foto.jpg']]);

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('INVALID_PHOTO');
    expect(testApp.storage.files.size).toBe(0);
    expect(testApp.database.photos.get(userA)).toBeNull();
  });

  it('recusa um arquivo com mais de 10 MB (CA-05)', async () => {
    const response = await upload([
      ['photo', new Uint8Array(10 * 1024 * 1024 + 1), 'grande.jpg'],
    ]);

    expect(response.statusCode).toBe(413);
    expect(response.json().code).toBe('PHOTO_TOO_LARGE');
    expect(testApp.storage.files.size).toBe(0);
  });

  it.each<[string, (photo: Buffer) => MultipartPart[]]>([
    ['sem o campo photo', () => []],
    ['com o arquivo em outro campo', (photo) => [['avatar', photo, 'a.jpg']]],
    [
      'com dois arquivos',
      (photo) => [
        ['photo', photo, 'a.jpg'],
        ['photo', photo, 'b.jpg'],
      ],
    ],
    [
      'com campo de texto',
      (photo) => [
        ['name', 'Ana'],
        ['photo', photo, 'a.jpg'],
      ],
    ],
  ])('recusa a requisição %s (CA-06)', async (_, parts) => {
    const response = await upload(parts(await jpeg()));

    expect(response.statusCode).toBe(422);
    expect(response.json().code).toBe('VALIDATION_ERROR');
    expect(testApp.storage.files.size).toBe(0);
  });

  it('não troca a foto quando o armazenamento falha (CA-09)', async () => {
    testApp.storage.failNextSave();

    const response = await upload([['photo', await jpeg(), 'a.jpg']]);

    expect(response.statusCode).toBe(500);
    expect(response.json().code).toBe('INTERNAL_ERROR');
    expect(testApp.database.photos.get(userA)).toBeNull();
  });

  it('apaga a foto nova quando o banco falha (CA-10)', async () => {
    testApp.database.failNextReplace();

    const response = await upload([['photo', await jpeg(), 'a.jpg']]);

    expect(response.statusCode).toBe(500);
    expect(testApp.storage.files.size).toBe(0);
  });

  it('recusa a sessão de uma conta que não existe mais (CA-12)', async () => {
    const response = await upload([['photo', await jpeg(), 'a.jpg']], {
      userId: '0193a3b2-7c4e-7a1d-9f00-000000000000',
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe('UNAUTHENTICATED');
    expect(testApp.storage.files.size).toBe(0);
  });

  it('exige sessão para enviar e para ver uma foto (CA-13)', async () => {
    testApp.database.insertUser(userA, oldPhoto);
    await testApp.storage.save(userA, oldPhoto, new Uint8Array([1]));

    const sent = await upload([['photo', await jpeg(), 'a.jpg']], {
      userId: null,
    });
    const read = await get(
      `/api/users/${userA}/profile-photo/${oldPhoto}`,
      null,
    );

    expect([sent.statusCode, sent.json().code]).toEqual([
      401,
      'UNAUTHENTICATED',
    ]);
    expect([read.statusCode, read.json().code]).toEqual([
      401,
      'UNAUTHENTICATED',
    ]);
  });

  it('exige o header do cliente web para enviar (CA-14)', async () => {
    const response = await upload([['photo', await jpeg(), 'a.jpg']], {
      headers: {},
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().code).toBe('CSRF_CHECK_FAILED');
  });

  it.each([
    ['com id fora do formato', `/api/users/abc/profile-photo/${oldPhoto}`],
    [
      'que não é a atual',
      `/api/users/${userA}/profile-photo/0193a3b2-9d10-7c2e-8f11-000000000009`,
    ],
    [
      'de usuário inexistente',
      `/api/users/0193a3b2-7c4e-7a1d-9f00-000000000000/profile-photo/${oldPhoto}`,
    ],
  ])('responde 404 para a foto %s (CA-16)', async (_, url) => {
    testApp.database.insertUser(userA, oldPhoto);
    await testApp.storage.save(userA, oldPhoto, new Uint8Array([1]));

    const response = await get(url);

    expect(response.statusCode).toBe(404);
    expect(response.json().code).toBe('PROFILE_PHOTO_NOT_FOUND');
  });
});
