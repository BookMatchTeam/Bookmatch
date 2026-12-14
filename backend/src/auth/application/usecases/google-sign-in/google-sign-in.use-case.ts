import type { User } from '../../entities/user.entity.js';
import { Email } from '../../entities/vo/email.vo.js';
import { GoogleEmailNotVerifiedException } from '../../exceptions/google-email-not-verified.exception.js';
import type { GoogleSignInGateway } from './google-sign-in.gateway.js';
import type { GoogleSignInInput } from './google-sign-in.input.js';
import type {
  GoogleSignInAccount,
  GoogleSignInOutput,
} from './google-sign-in.output.js';

export class GoogleSignInUseCase {
  constructor(private readonly gateway: GoogleSignInGateway) {}

  async execute(input: GoogleSignInInput): Promise<GoogleSignInOutput> {
    if (!input.emailVerified) throw new GoogleEmailNotVerifiedException();
    const email = Email.normalize(input.email);

    const linked = await this.gateway.findUserByGoogleSubject(input.subject);
    if (linked) return { kind: 'account', account: toAccount(linked) };

    const user = await this.gateway.findUserByEmail(email);
    if (!user) {
      return {
        kind: 'signup',
        subject: input.subject,
        email,
        name: input.name,
      };
    }
    user.linkGoogle(input.subject);
    await this.gateway.linkGoogle(user);
    return { kind: 'account', account: toAccount(user) };
  }
}

function toAccount(user: User): GoogleSignInAccount {
  return {
    id: user.id,
    name: user.name.value,
    email: user.email.value,
    city: { id: user.city.id, name: user.city.name, uf: user.city.uf },
  };
}
