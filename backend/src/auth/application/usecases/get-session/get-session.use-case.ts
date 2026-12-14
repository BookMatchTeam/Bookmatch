import { UnauthenticatedException } from '../../exceptions/unauthenticated.exception.js';
import type { GetSessionGateway } from './get-session.gateway.js';
import type { GetSessionInput } from './get-session.input.js';
import type { GetSessionOutput } from './get-session.output.js';

export interface GetSessionDependencies {
  readonly gateway: GetSessionGateway;
}

/**
 * Devolve a conta dona de uma sessão já validada. Uma conta que não existe
 * mais ou não pode entrar invalida a sessão (RN-14).
 */
export class GetSessionUseCase {
  constructor(private readonly deps: GetSessionDependencies) {}

  async execute(input: GetSessionInput): Promise<GetSessionOutput> {
    const user = await this.deps.gateway.findUserById(input.userId);

    if (user === null || !user.canSignIn()) {
      throw new UnauthenticatedException();
    }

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
