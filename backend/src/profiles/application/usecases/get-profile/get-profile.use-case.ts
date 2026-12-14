import type { GetProfileGateway } from './get-profile.gateway.js';
import type { GetProfileOutput } from './get-profile.output.js';
import type { GetProfileInput } from './get-profile.input.js';
import { AccountNotFoundException } from '../../exceptions/account-not-found.exception.js';

export class GetProfileUseCase {
  constructor(private readonly gateway: GetProfileGateway) {}

  async execute(input: GetProfileInput): Promise<GetProfileOutput> {
    const profile = await this.gateway.findProfile(input.userId);
    if (profile === null) throw new AccountNotFoundException();

    return profile;
  }
}
