import { InMemoryLocationsDatabase } from '../../../testing/in-memory-locations-database.js';
import type { CityOutput } from './search-cities.output.js';
import type { SearchCitiesGateway } from './search-cities.gateway.js';
import {
  MAX_CITY_RESULTS,
  SearchCitiesUseCase,
} from './search-cities.use-case.js';

function city(id: number, name: string, uf = 'SP'): CityOutput {
  return { id, name, uf };
}

describe('SearchCitiesUseCase', () => {
  it('busca pelo termo sem os espaços das pontas e pela sigla em maiúsculas (RN-14, RN-15)', async () => {
    const calls: [string, string | null][] = [];
    const gateway: SearchCitiesGateway = {
      findCitiesContaining: async (term, uf) => {
        calls.push([term, uf]);
        return [];
      },
    };

    await new SearchCitiesUseCase(gateway).execute({
      search: '  camp ',
      state: 'sp',
    });
    await new SearchCitiesUseCase(gateway).execute({ search: 'camp' });

    expect(calls).toEqual([
      ['camp', 'SP'],
      ['camp', null],
    ]);
  });

  it('põe primeiro as cidades que começam com o termo, ignorando acentos (RN-16)', async () => {
    const useCase = new SearchCitiesUseCase(
      new InMemoryLocationsDatabase(
        [],
        [
          city(3550308, 'São Paulo'),
          city(4314100, 'Paulo Bento', 'RS'),
          city(2700000, 'Paulo Jacinto', 'AL'),
          city(2900000, 'Paulo Afonso', 'BA'),
        ],
      ),
    );

    await expect(useCase.execute({ search: 'paulo' })).resolves.toEqual([
      city(2900000, 'Paulo Afonso', 'BA'),
      city(4314100, 'Paulo Bento', 'RS'),
      city(2700000, 'Paulo Jacinto', 'AL'),
      city(3550308, 'São Paulo'),
    ]);
    await expect(useCase.execute({ search: 'sao' })).resolves.toEqual([
      city(3550308, 'São Paulo'),
    ]);
  });

  it('desempata cidades de mesmo nome pela sigla do estado (RN-16)', async () => {
    const useCase = new SearchCitiesUseCase(
      new InMemoryLocationsDatabase(
        [],
        [
          city(4302303, 'Bom Jesus', 'RS'),
          city(2201903, 'Bom Jesus', 'PI'),
          city(2400000, 'Bom Jesus do Norte', 'ES'),
        ],
      ),
    );

    await expect(useCase.execute({ search: 'bom jesus' })).resolves.toEqual([
      city(2201903, 'Bom Jesus', 'PI'),
      city(4302303, 'Bom Jesus', 'RS'),
      city(2400000, 'Bom Jesus do Norte', 'ES'),
    ]);
  });

  it(`devolve no máximo ${MAX_CITY_RESULTS} cidades (RN-16)`, async () => {
    const cities = Array.from({ length: 30 }, (_, index) =>
      city(3500000 + index, `Santa ${String(index).padStart(2, '0')}`),
    );
    const useCase = new SearchCitiesUseCase(
      new InMemoryLocationsDatabase([], cities),
    );

    const result = await useCase.execute({ search: 'sa' });

    expect(result).toHaveLength(MAX_CITY_RESULTS);
    expect(result[0].name).toBe('Santa 00');
  });

  it('filtra pelo estado e devolve lista vazia para uma sigla que não existe (RN-15)', async () => {
    const useCase = new SearchCitiesUseCase(new InMemoryLocationsDatabase());

    await expect(
      useCase.execute({ search: 'bom jesus', state: 'rs' }),
    ).resolves.toEqual([city(4302303, 'Bom Jesus', 'RS')]);
    await expect(
      useCase.execute({ search: 'bom jesus', state: 'XX' }),
    ).resolves.toEqual([]);
  });
});
