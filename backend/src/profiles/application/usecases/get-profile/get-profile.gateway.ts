import type { ProfileData } from '../../gateways/profile-data.js';

export interface GetProfileGateway {
  findProfile(userId: string): Promise<ProfileData | null>;
}
