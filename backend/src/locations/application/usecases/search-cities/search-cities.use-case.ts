import type { SearchCitiesGateway } from './search-cities.gateway.js';
import type { SearchCitiesInput } from './search-cities.input.js';
import type { CityOutput } from './search-cities.output.js';

/** Quantidade máxima de cidades devolvidas por busca (RN-16). */
export const MAX_CITY_RESULTS = 20;

const byName = new Intl.Collator('pt-BR', { sensitivity: 'base' });

/** Ignora maiúsculas e acentos, como a comparação do banco (RN-11). */
function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Busca cidades pelo nome. As que começam com o termo vêm antes das que o
 * contêm em outra posição; dentro de cada grupo, a ordem é pelo nome e depois
 * pela sigla do estado (RN-16).
 */
export class SearchCitiesUseCase {
  constructor(private readonly gateway: SearchCitiesGateway) {}

  async execute(input: SearchCitiesInput): Promise<CityOutput[]> {
    const term = input.search.trim();
    const uf = input.state === undefined ? null : input.state.toUpperCase();
    const folded = fold(term);
    const cities = await this.gateway.findCitiesContaining(term, uf);

    return cities
      .map((city) => ({ city, startsWith: fold(city.name).startsWith(folded) }))
      .sort(
        (a, b) =>
          Number(b.startsWith) - Number(a.startsWith) ||
          byName.compare(a.city.name, b.city.name) ||
          a.city.uf.localeCompare(b.city.uf),
      )
      .slice(0, MAX_CITY_RESULTS)
      .map(({ city }) => city);
  }
}
