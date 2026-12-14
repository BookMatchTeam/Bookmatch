import type { ListStatesGateway } from '../application/usecases/list-states/list-states.gateway.js';
import type { StateOutput } from '../application/usecases/list-states/list-states.output.js';
import type { SearchCitiesGateway } from '../application/usecases/search-cities/search-cities.gateway.js';
import type { CityOutput } from '../application/usecases/search-cities/search-cities.output.js';

/** Ignora maiúsculas e acentos, como a ordenação `utf8mb4_unicode_ci`. */
function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Alguns estados e municípios reais do IBGE, fora de ordem de propósito. */
export const SAMPLE_STATES: readonly StateOutput[] = [
  { id: 35, uf: 'SP', name: 'São Paulo' },
  { id: 12, uf: 'AC', name: 'Acre' },
  { id: 43, uf: 'RS', name: 'Rio Grande do Sul' },
  { id: 22, uf: 'PI', name: 'Piauí' },
  { id: 24, uf: 'RN', name: 'Rio Grande do Norte' },
];

export const SAMPLE_CITIES: readonly CityOutput[] = [
  { id: 3550308, name: 'São Paulo', uf: 'SP' },
  { id: 3509502, name: 'Campinas', uf: 'SP' },
  { id: 3509700, name: 'Campos do Jordão', uf: 'SP' },
  { id: 1200401, name: 'Rio Branco', uf: 'AC' },
  { id: 4302303, name: 'Bom Jesus', uf: 'RS' },
  { id: 2201903, name: 'Bom Jesus', uf: 'PI' },
  { id: 2408409, name: "Olho d'Água do Borges", uf: 'RN' },
  { id: 4314100, name: 'Paulo Bento', uf: 'RS' },
];

/**
 * Banco em memória que implementa os gateways de `locations`, com a mesma
 * comparação de nomes do MariaDB: sem diferença de maiúsculas e acentos, e
 * com `%` e `_` como texto comum.
 */
export class InMemoryLocationsDatabase
  implements ListStatesGateway, SearchCitiesGateway
{
  constructor(
    readonly states: readonly StateOutput[] = SAMPLE_STATES,
    readonly cities: readonly CityOutput[] = SAMPLE_CITIES,
  ) {}

  async listStates(): Promise<StateOutput[]> {
    return [...this.states];
  }

  async findCitiesContaining(
    term: string,
    uf: string | null,
  ): Promise<CityOutput[]> {
    const folded = fold(term);

    return this.cities.filter(
      (city) =>
        fold(city.name).includes(folded) && (uf === null || city.uf === uf),
    );
  }
}
