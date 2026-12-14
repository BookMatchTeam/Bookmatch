import { Email } from '../../entities/vo/email.vo.js';
import { InvalidCredentialsException } from '../../exceptions/invalid-credentials.exception.js';
import type { PasswordVerifier } from './password-verifier.gateway.js';
import type { SignInGateway } from './sign-in.gateway.js';
import type { SignInInput } from './sign-in.input.js';
import type { SignInOutput } from './sign-in.output.js';

export interface SignInDependencies {
  readonly gateway: SignInGateway;
  readonly passwordVerifier: PasswordVerifier;
  /**
   * Hash de uma senha qualquer, com os mesmos parâmetros dos hashes reais.
   * É conferido quando o e-mail não tem cadastro (RN-04).
   */
  readonly dummyPasswordHash: string;
}

/** Confere e-mail e senha de uma conta que pode entrar (RN-01 a RN-05). */
export class SignInUseCase {
  constructor(private readonly deps: SignInDependencies) {}

  async execute(input: SignInInput): Promise<SignInOutput> {
    const user = await this.deps.gateway.findUserByEmail(
      Email.normalize(input.email),
    );

    // A verificação roda mesmo sem cadastro, para o tempo de resposta não
    // revelar quais e-mails têm conta (RN-04).
    const passwordMatches = await this.deps.passwordVerifier.verify(
      user?.passwordHash ?? this.deps.dummyPasswordHash,
      input.password,
    );

    if (user === null || user.passwordHash === null || !passwordMatches) {
      throw new InvalidCredentialsException();
    }

    // O status só é conferido depois da senha (RN-05).
    user.signIn();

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
