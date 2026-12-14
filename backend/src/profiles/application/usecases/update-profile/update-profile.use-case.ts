import type { UpdateProfileGateway } from './update-profile.gateway.js';
import type { UpdateProfileOutput } from './update-profile.output.js';
import type { UpdateProfileInput } from './update-profile.input.js';
import { AccountNotFoundException } from '../../exceptions/account-not-found.exception.js';
import { ProfileBio } from '../../entities/vo/profile-bio.vo.js';
import { GenreSelection } from '../../entities/vo/genre-selection.vo.js';

export class UpdateProfileUseCase {
  constructor(private readonly gateway: UpdateProfileGateway) {}

  async execute(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
    const bio = ProfileBio.create(input.bio);
    const genres = GenreSelection.create(input.genreIds);
    const result = await this.gateway.replaceProfile(
      input.userId,
      bio.value,
      genres.ids,
    );
    if (result === null) throw new AccountNotFoundException();

    return result;
  }
}
