import type { MarkProfilePromptSeenGateway } from './mark-profile-prompt-seen.gateway.js';
import type { MarkProfilePromptSeenOutput } from './mark-profile-prompt-seen.output.js';
import type { MarkProfilePromptSeenInput } from './mark-profile-prompt-seen.input.js';
import { AccountNotFoundException } from '../../exceptions/account-not-found.exception.js';
import type { Clock } from '../../../../shared/application/clock.js';

export class MarkProfilePromptSeenUseCase {
  constructor(
    private readonly gateway: MarkProfilePromptSeenGateway,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: MarkProfilePromptSeenInput,
  ): Promise<MarkProfilePromptSeenOutput> {
    if (
      !(await this.gateway.markProfilePromptSeen(
        input.userId,
        this.clock.now(),
      ))
    )
      throw new AccountNotFoundException();
  }
}
