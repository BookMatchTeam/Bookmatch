import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { TermsAcceptance } from '../../../application/entities/terms-acceptance.entity.js';
import { User } from '../../../application/entities/user.entity.js';
import { BrazilianState } from '../../../application/entities/vo/brazilian-state.vo.js';
import { City } from '../../../application/entities/vo/city.vo.js';
import { Email } from '../../../application/entities/vo/email.vo.js';
import { PersonName } from '../../../application/entities/vo/person-name.vo.js';
import { PrismaGoogleAccountGateway } from './prisma-google-account.gateway.js';

describe('PrismaGoogleAccountGateway (integração)', () => {
  let prisma: PrismaService;
  let gateway: PrismaGoogleAccountGateway;
  const now = new Date('2026-12-09T00:00:00Z');

  beforeAll(() => {
    prisma = new PrismaService(validateEnvironment(process.env));
    gateway = new PrismaGoogleAccountGateway(prisma);
  });
  beforeEach(async () => {
    await resetDatabase(prisma);
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('cria conta sem senha, encontra pelo subject e protege unicidade', async () => {
    const user = User.createGoogleAccount({
      id: 'user-1',
      name: PersonName.create('Ana Souza'),
      email: Email.create('ana@example.com'),
      city: City.create('São Paulo'),
      state: BrazilianState.create('SP'),
      googleSubject: 'sub-1',
      createdAt: now,
      acceptedTermsVersions: ['1'],
    });
    const acceptance = TermsAcceptance.accept({
      id: 'terms-1',
      userId: user.id,
      termsVersion: '1',
      now,
    });
    await gateway.createGoogleAccount(user, acceptance);
    expect(await gateway.findUserByGoogleSubject('sub-1')).toMatchObject({
      id: 'user-1',
      passwordHash: null,
    });
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .passwordHash,
    ).toBeNull();
    await expect(
      gateway.createGoogleAccount(
        User.createGoogleAccount({
          id: 'user-2',
          name: user.name,
          email: Email.create('other@example.com'),
          city: user.city,
          state: user.state,
          googleSubject: 'sub-1',
          createdAt: now,
          acceptedTermsVersions: ['1'],
        }),
        TermsAcceptance.accept({
          id: 'terms-2',
          userId: 'user-2',
          termsVersion: '1',
          now,
        }),
      ),
    ).rejects.toMatchObject({ code: 'EMAIL_ALREADY_REGISTERED' });
  });
});
