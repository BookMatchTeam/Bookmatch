import type { Genre } from '../../gateways/profile-data.js';

export interface ListGenresGateway {
  listGenres(): Promise<Genre[]>;
}
