import { InMemoryAuthDatabase } from '../../../testing/in-memory-auth-database.js';
import { EmailNotVerifiedException } from '../../exceptions/email-not-verified.exception.js';
import { InvalidCredentialsException } from '../../exceptions/invalid-credentials.exception.js';
import type { PasswordVerifier } from './password-verifier.gateway.js';
import { SignInUseCase } from './sign-in.use-case.js';

const DUMMY_HASH = 'hash-fixo';

/** Confere `hash:<senha>`, no formato do `FakePasswordHasher`. */
class FakePasswordVerifier implements PasswordVerifier {
  readonly calls: Array<{ passwordHash: string; password: string }> = [];

  async verify(passwordHash: string, password: string): Promise<boolean> {
    this.calls.push({ passwordHash, password });
    return passwordHash === `hash:${password}`;
  }
}

function setup({
  status = 'ACTIVE',
  passwordHash = 'hash:Senha@1234',
}: {
  status?: 'ACTIVE' | 'PENDING_VERIFICATION';
  passwordHash?: string | null;
} = {}) {
  const database = new InMemoryAuthDatabase();
  const passwordVerifier = new FakePasswordVerifier();
  const useCase = new SignInUseCase({
    gateway: database,
    passwordVerifier,
    dummyPasswordHash: DUMMY_HASH,
  });
  database.insertUser({
    id: 'user-1',
    email: 'ana@exemplo.com',
    passwordHash,
    ...(passwordHash === null ? { googleSubject: 'google-subject-1' } : {}),
    status,
  });

  return { passwordVerifier, useCase };
}

describe('SignInUseCase', () => {
  it('devolve os dados públicos da conta ativa (CA-01)', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ email: 'ana@exemplo.com', password: 'Senha@1234' }),
    ).resolves.toEqual({
      id: 'user-1',
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      city: { id: 3550308, name: 'São Paulo', uf: 'SP' },
      profilePhotoId: null,
      profilePromptPending: true,
    });
  });

  it('normaliza o e-mail antes da busca (RN-01)', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ email: '  Ana@Exemplo.COM ', password: 'Senha@1234' }),
    ).resolves.toMatchObject({ id: 'user-1' });
  });

  it('recusa a senha errada com INVALID_CREDENTIALS (RN-03)', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ email: 'ana@exemplo.com', password: 'Errada@1234' }),
    ).rejects.toThrow(InvalidCredentialsException);
  });

  it('confere o hash fixo quando o e-mail não tem cadastro (RN-03, RN-04)', async () => {
    const { passwordVerifier, useCase } = setup();

    await expect(
      useCase.execute({ email: 'sem@exemplo.com', password: 'Senha@1234' }),
    ).rejects.toThrow(InvalidCredentialsException);
    expect(passwordVerifier.calls).toEqual([
      { passwordHash: DUMMY_HASH, password: 'Senha@1234' },
    ]);
  });

  it('recusa conta sem senha e confere o hash fixo (Google RN-21)', async () => {
    const { useCase, passwordVerifier } = setup({ passwordHash: null });
    await expect(
      useCase.execute({ email: 'ana@exemplo.com', password: 'qualquer' }),
    ).rejects.toThrow(InvalidCredentialsException);
    expect(passwordVerifier.calls).toEqual([
      { passwordHash: DUMMY_HASH, password: 'qualquer' },
    ]);
  });

  it('recusa a conta pendente com a senha certa (RN-05)', async () => {
    const { useCase } = setup({ status: 'PENDING_VERIFICATION' });

    await expect(
      useCase.execute({ email: 'ana@exemplo.com', password: 'Senha@1234' }),
    ).rejects.toThrow(EmailNotVerifiedException);
  });

  it('não revela o status da conta pendente a quem erra a senha (RN-05)', async () => {
    const { useCase } = setup({ status: 'PENDING_VERIFICATION' });

    await expect(
      useCase.execute({ email: 'ana@exemplo.com', password: 'Errada@1234' }),
    ).rejects.toThrow(InvalidCredentialsException);
  });

  it('não aplica as regras de formato do cadastro à senha (RN-02)', async () => {
    const { useCase } = setup({ passwordHash: 'hash:curta' });

    await expect(
      useCase.execute({ email: 'ana@exemplo.com', password: 'curta' }),
    ).resolves.toMatchObject({ id: 'user-1' });
  });
});
