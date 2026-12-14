import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { TermsAcceptance } from '../../entities/terms-acceptance.entity.js';
import { User } from '../../entities/user.entity.js';
import { Email } from '../../entities/vo/email.vo.js';
import { PersonName } from '../../entities/vo/person-name.vo.js';
import { InvalidCityException } from '../../exceptions/invalid-city.exception.js';
import { TermsNotAcceptedException } from '../../exceptions/terms-not-accepted.exception.js';
import type { CompleteGoogleSignUpGateway } from './complete-google-sign-up.gateway.js';
import type { CompleteGoogleSignUpInput } from './complete-google-sign-up.input.js';
import type { CompleteGoogleSignUpOutput } from './complete-google-sign-up.output.js';

export class CompleteGoogleSignUpUseCase {
  constructor(
    private readonly deps: {
      gateway: CompleteGoogleSignUpGateway;
      clock: Clock;
      idGenerator: IdGenerator;
      termsVersion: string;
    },
  ) {}

  async execute(
    input: CompleteGoogleSignUpInput,
  ): Promise<CompleteGoogleSignUpOutput> {
    const name = PersonName.create(input.name);
    const email = Email.create(input.email);
    const city = await this.deps.gateway.findCityById(input.cityId);
    if (city === null) throw new InvalidCityException();
    if (!input.acceptedTerms) throw new TermsNotAcceptedException();
    const now = this.deps.clock.now();
    const user = User.createGoogleAccount({
      id: this.deps.idGenerator.generate(),
      name,
      email,
      city,
      googleSubject: input.subject,
      createdAt: now,
      acceptedTermsVersions: [this.deps.termsVersion],
    });
    const acceptance = TermsAcceptance.accept({
      id: this.deps.idGenerator.generate(),
      userId: user.id,
      termsVersion: this.deps.termsVersion,
      now,
    });
    await this.deps.gateway.createGoogleAccount(user, acceptance);
    return {
      id: user.id,
      name: user.name.value,
      email: user.email.value,
      city: { id: user.city.id, name: user.city.name, uf: user.city.uf },
      profilePhotoId: user.profilePhotoId,
      profilePromptPending: user.profilePromptPending,
    };
  }
}
