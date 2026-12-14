import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import {
  BOOK_PHOTO_STORAGE,
  CREATE_BOOK_GATEWAY,
  GET_BOOK_PHOTO_GATEWAY,
  LIST_BOOK_FEED_GATEWAY,
  LIST_MY_BOOKS_GATEWAY,
} from '../../src/books/infra/books.tokens.js';
import { InMemoryBookPhotoStorage } from '../../src/books/testing/in-memory-book-photo-storage.js';
import { InMemoryBooksDatabase } from '../../src/books/testing/in-memory-books-database.js';
import { createTestApp, type TestApp } from './test-app.js';

export interface BooksTestApp extends TestApp {
  readonly database: InMemoryBooksDatabase;
  readonly storage: InMemoryBookPhotoStorage;
  /** Cookie de sessão válido para o usuário informado. */
  sessionCookie(userId: string): Promise<string>;
}

/**
 * Aplicação completa com o banco de `books` e o armazenamento de fotos em
 * memória. O tratamento das fotos com o `sharp` é real.
 */
export async function createBooksTestApp(): Promise<BooksTestApp> {
  const database = new InMemoryBooksDatabase();
  const storage = new InMemoryBookPhotoStorage();
  const testApp = await createTestApp({
    overrides: [
      { provide: CREATE_BOOK_GATEWAY, useValue: database },
      { provide: LIST_MY_BOOKS_GATEWAY, useValue: database },
      { provide: GET_BOOK_PHOTO_GATEWAY, useValue: database },
      { provide: LIST_BOOK_FEED_GATEWAY, useValue: database },
      { provide: BOOK_PHOTO_STORAGE, useValue: storage },
    ],
  });
  const tokens = testApp.app.get(SessionTokenService);

  return {
    ...testApp,
    database,
    storage,
    sessionCookie: async (userId) =>
      `bookmatch_session=${await tokens.issue(userId)}`,
  };
}

export type MultipartPart =
  | readonly [name: string, value: string]
  | readonly [name: string, file: Uint8Array, filename: string, type?: string];

/** Monta um corpo `multipart/form-data` como o navegador. */
export async function multipart(
  parts: readonly MultipartPart[],
): Promise<{ payload: Buffer; contentType: string }> {
  const form = new FormData();

  for (const [name, value, filename, type] of parts) {
    if (typeof value === 'string') {
      form.append(name, value);
    } else {
      form.append(
        name,
        new Blob([Uint8Array.from(value)], { type: type ?? 'image/jpeg' }),
        filename,
      );
    }
  }

  const request = new Request('http://localhost/', {
    method: 'POST',
    body: form,
  });

  return {
    payload: Buffer.from(await request.arrayBuffer()),
    contentType: request.headers.get('content-type')!,
  };
}
