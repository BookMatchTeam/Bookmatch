import type { CityOutput } from './search-cities.output.js';

export interface SearchCitiesGateway {
  /**
   * Cidades cujo nome contém `term` em qualquer posição, sem diferença de
   * maiúsculas e acentos e com `%` e `_` como texto comum (RN-11, RN-14).
   * Com `uf`, só as cidades desse estado (RN-15). Em qualquer ordem.
   */
  findCitiesContaining(term: string, uf: string | null): Promise<CityOutput[]>;
}
