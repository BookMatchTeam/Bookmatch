import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { PrismaProfilePhotoGateway } from './prisma-profile-photo.gateway.js';

const now = new Date('2026-12-14T15:30:00.000Z');
const photo1 = '0193a3b2-9d10-7c2e-8f11-000000000001';
const photo2 = '0193a3b2-9d10-7c2e-8f11-000000000002';

describe('PrismaProfilePhotoGateway (integração)', () => {
  let prisma: PrismaService;
  let gateway: PrismaProfilePhotoGateway;

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    gateway = new PrismaProfilePhotoGateway(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    await prisma.user.create({
      data: {
        id: 'user-1',
        name: 'Ana Souza',
        email: 'user-1@exemplo.com',
        passwordHash: '$argon2id$hash',
        // São Paulo (IBGE), das tabelas de referência populadas pela migration.
        cityId: 3550308,
        status: 'ACTIVE',
        createdAt: now,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('troca a foto atual e devolve a anterior (CA-01, CA-07)', async () => {
    await expect(gateway.findCurrentPhotoId('user-1')).resolves.toBeNull();

    await expect(
      gateway.replaceProfilePhoto('user-1', photo1),
    ).resolves.toEqual({ previousPhotoId: null });
    await expect(
      gateway.replaceProfilePhoto('user-1', photo2),
    ).resolves.toEqual({ previousPhotoId: photo1 });

    await expect(gateway.findCurrentPhotoId('user-1')).resolves.toBe(photo2);
    const row = await prisma.user.findUniqueOrThrow({
      where: { id: 'user-1' },
    });
    expect(row.profilePhotoId).toBe(photo2);
  });

  it('devolve null para um usuário que não existe (CA-12, CA-16)', async () => {
    await expect(
      gateway.replaceProfilePhoto('user-2', photo1),
    ).resolves.toBeNull();
    await expect(gateway.findCurrentPhotoId('user-2')).resolves.toBeNull();
  });
});
