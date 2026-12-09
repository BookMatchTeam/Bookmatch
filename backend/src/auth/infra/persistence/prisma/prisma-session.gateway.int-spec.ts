import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { TermsAcceptance } from '../../../application/entities/terms-acceptance.entity.js';
import { User } from '../../../application/entities/user.entity.js';
import { VerificationCode } from '../../../application/entities/verification-code.entity.js';
import { BrazilianState } from '../../../application/entities/vo/brazilian-state.vo.js';
import { City } from '../../../application/entities/vo/city.vo.js';
import { Email } from '../../../application/entities/vo/email.vo.js';
import { PersonName } from '../../../application/entities/vo/person-name.vo.js';
import { PrismaCreateAccountGateway } from './prisma-create-account.gateway.js';
import { PrismaSessionGateway } from './prisma-session.gateway.js';

const now = new Date('2026-11-16T10:00:00.000Z');

describe('PrismaSessionGateway (integração)', () => {
  let prisma: PrismaService;
  let gateway: PrismaSessionGateway;

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    gateway = new PrismaSessionGateway(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function storeActiveAccount() {
    const user = User.createAccount({
      id: 'user-1',
      name: PersonName.create('Ana Souza'),
      email: Email.create('ana@exemplo.com'),
      passwordHash: '$argon2id$hash',
      city: City.create('São Paulo'),
      state: BrazilianState.create('SP'),
      termsVersion: '1',
      now,
    });
    await new PrismaCreateAccountGateway(prisma).createAccount({
      user,
      termsAcceptance: TermsAcceptance.accept({
        id: 'terms-1',
        userId: user.id,
        termsVersion: '1',
        now,
      }),
      verificationCode: VerificationCode.issue({
        id: 'code-1',
        userId: user.id,
        codeHash: '0'.repeat(64),
        previousIssuedAt: [],
        now,
      }),
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { status: 'ACTIVE' },
    });
  }

  function expectAna(user: User | null) {
    expect(user?.id).toBe('user-1');
    expect(user?.name.value).toBe('Ana Souza');
    expect(user?.email.value).toBe('ana@exemplo.com');
    expect(user?.passwordHash).toBe('$argon2id$hash');
    expect(user?.city.value).toBe('São Paulo');
    expect(user?.state.value).toBe('SP');
    expect(user?.status).toBe('ACTIVE');
  }

  it('busca a conta pelo e-mail normalizado (RN-01, RN-02)', async () => {
    await storeActiveAccount();

    expectAna(await gateway.findUserByEmail('ana@exemplo.com'));
    await expect(
      gateway.findUserByEmail('sem@exemplo.com'),
    ).resolves.toBeNull();
  });

  it('busca a conta pelo id do sub do JWT (RN-14)', async () => {
    await storeActiveAccount();

    expectAna(await gateway.findUserById('user-1'));
    await expect(gateway.findUserById('ausente')).resolves.toBeNull();
  });
});
