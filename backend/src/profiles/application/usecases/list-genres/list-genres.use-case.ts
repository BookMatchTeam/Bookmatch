import type { ListGenresGateway } from './list-genres.gateway.js';
import type { ListGenresOutput } from './list-genres.output.js';

export class ListGenresUseCase {
  constructor(private readonly gateway: ListGenresGateway) {}

  async execute(): Promise<ListGenresOutput> {
    return this.gateway.listGenres();
  }
}
