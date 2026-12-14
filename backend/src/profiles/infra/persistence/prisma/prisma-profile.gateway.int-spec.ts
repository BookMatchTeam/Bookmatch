import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { PrismaProfileGateway } from './prisma-profile.gateway.js';
import { PrismaSessionGateway } from '../../../../auth/infra/persistence/prisma/prisma-session.gateway.js';
import { PersonName } from '../../../../auth/application/entities/vo/person-name.vo.js';

const now = new Date('2026-12-14T12:00:00Z');

describe('Perfil e sessão (integração)', () => {
  let prisma: PrismaService;
  let gateway: PrismaProfileGateway;
  let auth: PrismaSessionGateway;

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    gateway = new PrismaProfileGateway(prisma);
    auth = new PrismaSessionGateway(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    await prisma.user.create({
      data: {
        id: 'ana',
        name: 'Ana Souza',
        email: 'ana@example.com',
        passwordHash: null,
        googleSubject: 'google-ana',
        cityId: 3550308,
        status: 'ACTIVE',
        createdAt: now,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('a migration cria os 12 gêneros esperados em ordem alfabética', async () => {
    expect(await gateway.listGenres()).toEqual([
      { id: 'autoajuda', name: 'Autoajuda' },
      { id: 'biografias', name: 'Biografias e memórias' },
      { id: 'classicos', name: 'Clássicos' },
      { id: 'fantasia', name: 'Fantasia' },
      { id: 'ficcao-cientifica', name: 'Ficção científica' },
      { id: 'hqs-mangas', name: 'HQs e mangás' },
      { id: 'infantojuvenil', name: 'Infantojuvenil' },
      { id: 'nao-ficcao', name: 'Não ficção' },
      { id: 'poesia', name: 'Poesia' },
      { id: 'romance', name: 'Romance' },
      { id: 'suspense-misterio', name: 'Suspense e mistério' },
      { id: 'terror', name: 'Terror' },
    ]);
  });

  it('lê, substitui, ordena e limpa o perfil persistido', async () => {
    expect(await gateway.findProfile('ana')).toEqual({ bio: null, genres: [] });
    const result = await gateway.replaceProfile('ana', 'Leio sempre', [
      'poesia',
      'classicos',
    ]);
    expect(result).toEqual({
      bio: 'Leio sempre',
      genres: [
        { id: 'classicos', name: 'Clássicos' },
        { id: 'poesia', name: 'Poesia' },
      ],
    });
    expect(await gateway.findProfile('ana')).toEqual(result);
    await gateway.replaceProfile('ana', null, []);
    expect(await gateway.findProfile('ana')).toEqual({ bio: null, genres: [] });
  });

  it('persiste 300 caracteres Unicode sem truncar emojis', async () => {
    const bio = '📚'.repeat(300);
    await gateway.replaceProfile('ana', bio, []);
    expect(await gateway.findProfile('ana')).toEqual({ bio, genres: [] });
  });

  it('gênero inválido não altera texto nem escolhas existentes', async () => {
    await gateway.replaceProfile('ana', 'antes', ['poesia']);
    await expect(
      gateway.replaceProfile('ana', 'depois', ['romance', 'inexistente']),
    ).rejects.toMatchObject({ code: 'GENRE_NOT_FOUND' });
    expect(await gateway.findProfile('ana')).toEqual({
      bio: 'antes',
      genres: [{ id: 'poesia', name: 'Poesia' }],
    });
  });

  it('duas gravações concorrentes substituem integralmente, sem misturar gêneros', async () => {
    await Promise.all([
      gateway.replaceProfile('ana', 'primeira', ['poesia']),
      gateway.replaceProfile('ana', 'segunda', ['romance']),
    ]);
    const profile = await gateway.findProfile('ana');
    expect([
      { bio: 'primeira', genres: [{ id: 'poesia', name: 'Poesia' }] },
      { bio: 'segunda', genres: [{ id: 'romance', name: 'Romance' }] },
    ]).toContainEqual(profile);
  });

  it('conta existente tem convite pendente e avisos preservam a primeira data', async () => {
    expect((await auth.findUserById('ana'))?.profilePromptPending).toBe(true);
    await gateway.markProfilePromptSeen('ana', now);
    await gateway.markProfilePromptSeen('ana', new Date('2026-12-15'));
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: 'ana' } }))
        .profilePromptSeenAt,
    ).toEqual(now);
    expect((await auth.findUserById('ana'))?.profilePromptPending).toBe(false);
    expect(
      (await auth.findUserByEmail('ana@example.com'))?.profilePromptPending,
    ).toBe(false);
  });

  it('avisos concorrentes só gravam a primeira data', async () => {
    await Promise.all([
      gateway.markProfilePromptSeen('ana', now),
      gateway.markProfilePromptSeen('ana', now),
    ]);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: 'ana' } }))
        .profilePromptSeenAt,
    ).toEqual(now);
  });

  it('troca o nome de conta Google e o mantém na consulta seguinte', async () => {
    const user = (await auth.findUserById('ana'))!;
    user.changeName(PersonName.create('Ana Lima'));
    expect(await auth.changeName(user)).toBe(true);
    expect((await auth.findUserById('ana'))?.name.value).toBe('Ana Lima');
  });

  it('conta removida não é recriada pelas gravações', async () => {
    expect(await gateway.findProfile('removida')).toBeNull();
    expect(await gateway.replaceProfile('removida', null, [])).toBeNull();
    expect(await gateway.markProfilePromptSeen('removida', now)).toBe(false);
  });

  it('excluir usuário apaga as associações sem apagar o catálogo', async () => {
    await gateway.replaceProfile('ana', null, ['poesia']);
    await prisma.user.delete({ where: { id: 'ana' } });
    expect(await prisma.userGenre.count()).toBe(0);
    expect(await prisma.genre.count()).toBe(12);
  });
});
