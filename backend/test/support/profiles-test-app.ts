import { SessionTokenService } from '../../src/auth/infra/session/session-token.service.js';
import {
  GET_PROFILE_GATEWAY,
  UPDATE_PROFILE_GATEWAY,
  LIST_GENRES_GATEWAY,
  MARK_PROFILE_PROMPT_SEEN_GATEWAY,
  CHANGE_PROFILE_PHOTO_GATEWAY,
  GET_PROFILE_PHOTO_GATEWAY,
  PROFILE_PHOTO_STORAGE,
} from '../../src/profiles/infra/profiles.tokens.js';
import { InMemoryProfilePhotoStorage } from '../../src/profiles/testing/in-memory-profile-photo-storage.js';
import { InMemoryProfilesDatabase } from '../../src/profiles/testing/in-memory-profiles-database.js';
import { createTestApp, type TestApp } from './test-app.js';

export interface ProfilesTestApp extends TestApp {
  readonly database: InMemoryProfilesDatabase;
  readonly storage: InMemoryProfilePhotoStorage;
  /** Cookie de sessão válido para o usuário informado. */
  sessionCookie(userId: string): Promise<string>;
}

/**
 * Aplicação completa com a coluna da foto de perfil e o armazenamento em
 * memória. O tratamento da foto com o `sharp` é real.
 */
export async function createProfilesTestApp(): Promise<ProfilesTestApp> {
  const database = new InMemoryProfilesDatabase();
  const storage = new InMemoryProfilePhotoStorage();
  const testApp = await createTestApp({
    overrides: [
      { provide: GET_PROFILE_GATEWAY, useValue: database },
      { provide: UPDATE_PROFILE_GATEWAY, useValue: database },
      { provide: LIST_GENRES_GATEWAY, useValue: database },
      { provide: MARK_PROFILE_PROMPT_SEEN_GATEWAY, useValue: database },

      { provide: CHANGE_PROFILE_PHOTO_GATEWAY, useValue: database },
      { provide: GET_PROFILE_PHOTO_GATEWAY, useValue: database },
      { provide: PROFILE_PHOTO_STORAGE, useValue: storage },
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
