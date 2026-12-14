import type { ProfileData } from '../../gateways/profile-data.js';

export interface UpdateProfileGateway {
  replaceProfile(
    userId: string,
    bio: string | null,
    genreIds: readonly string[],
  ): Promise<ProfileData | null>;
}
