import { InMemoryLocationsDatabase } from '../../../testing/in-memory-locations-database.js';
import { ListStatesUseCase } from './list-states.use-case.js';

describe('ListStatesUseCase', () => {
  it('devolve os estados em ordem alfabética de nome (RN-13)', async () => {
    const useCase = new ListStatesUseCase(
      new InMemoryLocationsDatabase([
        { id: 35, uf: 'SP', name: 'São Paulo' },
        { id: 16, uf: 'AP', name: 'Amapá' },
        { id: 12, uf: 'AC', name: 'Acre' },
        { id: 13, uf: 'AM', name: 'Amazonas' },
      ]),
    );

    await expect(useCase.execute()).resolves.toEqual([
      { id: 12, uf: 'AC', name: 'Acre' },
      { id: 16, uf: 'AP', name: 'Amapá' },
      { id: 13, uf: 'AM', name: 'Amazonas' },
      { id: 35, uf: 'SP', name: 'São Paulo' },
    ]);
  });
});
