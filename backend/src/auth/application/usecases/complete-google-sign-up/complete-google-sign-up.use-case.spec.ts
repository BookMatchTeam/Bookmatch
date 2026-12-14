import { InMemoryAuthDatabase } from '../../../testing/in-memory-auth-database.js';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
import type { CompleteGoogleSignUpInput } from './complete-google-sign-up.input.js';
import { CompleteGoogleSignUpUseCase } from './complete-google-sign-up.use-case.js';

const now = new Date('2026-12-09T00:00:00Z');

function setup() {
  const db = new InMemoryAuthDatabase();
  const useCase = new CompleteGoogleSignUpUseCase({
    gateway: db,
    clock: new FixedClock(now),
    idGenerator: new FixedIdGenerator('user-1', 'terms-1'),
    termsVersion: '1',
  });
  return { db, useCase };
}

function input(
  overrides: Partial<CompleteGoogleSignUpInput> = {},
): CompleteGoogleSignUpInput {
  return {
    subject: 'sub-1',
    email: 'ana@example.com',
    name: 'Ana Souza',
    cityId: 3550308,
    acceptedTerms: true,
    ...overrides,
  };
}

describe('CompleteGoogleSignUpUseCase', () => {
  it('cria conta ativa, sem senha e vinculada ao Google (CA-17)', async () => {
    const { db, useCase } = setup();

    const result = await useCase.execute(input({ email: 'Ana@Example.com' }));

    expect(result).toEqual({
      id: 'user-1',
      name: 'Ana Souza',
      email: 'ana@example.com',
      city: { id: 3550308, name: 'São Paulo', uf: 'SP' },
      profilePhotoId: null,
      profilePromptPending: true,
    });
    expect(db.userByEmail('ana@example.com')).toMatchObject({
      passwordHash: null,
      googleSubject: 'sub-1',
      status: 'ACTIVE',
      createdAt: now,
    });
  });

  it('registra o aceite da versão atual dos termos (CA-17)', async () => {
    const { db, useCase } = setup();

    await useCase.execute(input());

    expect(db.termsAcceptances).toEqual([
      { id: 'terms-1', userId: 'user-1', termsVersion: '1', acceptedAt: now },
    ]);
  });

  it('usa o nome editado em vez do nome do Google (RN-16)', async () => {
    const { db, useCase } = setup();

    await useCase.execute(input({ name: '  Ana Lima  ' }));

    expect(db.userByEmail('ana@example.com')?.name).toBe('Ana Lima');
  });

  it.each([
    ['nome', { name: 'A' }, 'INVALID_NAME'],
    ['cidade', { cityId: 9999999 }, 'INVALID_CITY'],
    ['termos', { acceptedTerms: false }, 'TERMS_NOT_ACCEPTED'],
  ] as const)(
    'recusa %s inválido sem criar conta (CA-18)',
    async (_field, overrides, code) => {
      const { db, useCase } = setup();

      await expect(useCase.execute(input(overrides))).rejects.toMatchObject({
        code,
      });
      expect(db.users).toHaveLength(0);
      expect(db.termsAcceptances).toHaveLength(0);
    },
  );

  it('recusa e-mail que ganhou conta depois do retorno do Google (CA-20)', async () => {
    const { db, useCase } = setup();
    db.insertUser({ id: 'other', email: 'ana@example.com', status: 'ACTIVE' });

    await expect(useCase.execute(input())).rejects.toMatchObject({
      code: 'EMAIL_ALREADY_REGISTERED',
    });
    expect(db.users).toHaveLength(1);
  });

  it('recusa subject que já ganhou conta (CA-20)', async () => {
    const { db, useCase } = setup();
    db.insertUser({
      id: 'other',
      email: 'outra@example.com',
      googleSubject: 'sub-1',
      status: 'ACTIVE',
    });

    await expect(useCase.execute(input())).rejects.toMatchObject({
      code: 'EMAIL_ALREADY_REGISTERED',
    });
    expect(db.users).toHaveLength(1);
  });
});
