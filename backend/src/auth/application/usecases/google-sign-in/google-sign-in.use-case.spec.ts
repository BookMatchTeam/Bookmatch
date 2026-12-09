import { InMemoryAuthDatabase } from '../../../testing/in-memory-auth-database.js';
import type { GoogleSignInInput } from './google-sign-in.input.js';
import { GoogleSignInUseCase } from './google-sign-in.use-case.js';

function input(overrides: Partial<GoogleSignInInput> = {}): GoogleSignInInput {
  return {
    subject: 'sub-1',
    email: 'ana@example.com',
    emailVerified: true,
    name: 'Ana do Google',
    ...overrides,
  };
}

describe('GoogleSignInUseCase', () => {
  it('entra pelo subject mesmo com email alterado (CA-11)', async () => {
    const db = new InMemoryAuthDatabase();
    db.insertUser({
      id: 'user-1',
      email: 'old@example.com',
      googleSubject: 'sub-1',
      status: 'ACTIVE',
    });
    const result = await new GoogleSignInUseCase(db).execute(
      input({ email: 'new@example.com' }),
    );
    expect(result).toMatchObject({
      kind: 'account',
      account: { id: 'user-1', email: 'old@example.com' },
    });
    expect(db.userByEmail('old@example.com')?.email).toBe('old@example.com');
  });

  it('vincula conta ativa pelo e-mail mantendo a senha (CA-12)', async () => {
    const db = new InMemoryAuthDatabase();
    db.insertUser({
      id: 'user-1',
      email: 'ana@example.com',
      passwordHash: 'hash:Senha@1234',
      status: 'ACTIVE',
    });

    const result = await new GoogleSignInUseCase(db).execute(
      input({ email: ' Ana@Example.com ' }),
    );

    expect(result.kind).toBe('account');
    expect(db.userByEmail('ana@example.com')).toMatchObject({
      googleSubject: 'sub-1',
      passwordHash: 'hash:Senha@1234',
    });
  });

  it('ativa e vincula conta pendente mantendo senha e dados (CA-13)', async () => {
    const db = new InMemoryAuthDatabase();
    db.insertUser({
      id: 'user-1',
      email: 'ana@example.com',
      name: 'Ana Pendente',
      passwordHash: 'hash:Senha@1234',
      city: 'Recife',
      state: 'PE',
      status: 'PENDING_VERIFICATION',
    });

    const result = await new GoogleSignInUseCase(db).execute(input());

    expect(result.kind).toBe('account');
    expect(db.userByEmail('ana@example.com')).toMatchObject({
      googleSubject: 'sub-1',
      status: 'ACTIVE',
      name: 'Ana Pendente',
      passwordHash: 'hash:Senha@1234',
      city: 'Recife',
      state: 'PE',
    });
  });

  it('recusa email vinculado a outro subject sem alterar a conta (CA-14)', async () => {
    const db = new InMemoryAuthDatabase();
    db.insertUser({
      id: 'user-1',
      email: 'ana@example.com',
      googleSubject: 'other',
      status: 'ACTIVE',
    });
    await expect(
      new GoogleSignInUseCase(db).execute(input()),
    ).rejects.toMatchObject({ code: 'GOOGLE_ACCOUNT_LINKED' });
    expect(db.userByEmail('ana@example.com')?.googleSubject).toBe('other');
  });

  it('recusa e-mail não verificado no Google sem criar nem alterar conta (CA-09)', async () => {
    const db = new InMemoryAuthDatabase();
    db.insertUser({
      id: 'user-1',
      email: 'ana@example.com',
      status: 'PENDING_VERIFICATION',
    });

    await expect(
      new GoogleSignInUseCase(db).execute(input({ emailVerified: false })),
    ).rejects.toMatchObject({ code: 'GOOGLE_EMAIL_NOT_VERIFIED' });
    expect(db.users).toHaveLength(1);
    expect(db.userByEmail('ana@example.com')).toMatchObject({
      status: 'PENDING_VERIFICATION',
    });
    expect(db.userByEmail('ana@example.com')?.googleSubject).toBeUndefined();
  });

  it('pede cadastro com o e-mail normalizado e o nome, sem criar conta (CA-15)', async () => {
    const db = new InMemoryAuthDatabase();
    expect(
      await new GoogleSignInUseCase(db).execute(
        input({ email: ' Ana@Example.COM ' }),
      ),
    ).toEqual({
      kind: 'signup',
      subject: 'sub-1',
      email: 'ana@example.com',
      name: 'Ana do Google',
    });
    expect(db.users).toHaveLength(0);
  });
});
