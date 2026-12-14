import { validateEnvironment } from '../../../../config/environment.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { resetDatabase } from '../../../../../test/support/test-database.js';
import { SearchCitiesUseCase } from '../../../application/usecases/search-cities/search-cities.use-case.js';
import { PrismaLocationsGateway } from './prisma-locations.gateway.js';

/**
 * Usa os estados e municípios gravados pelas migrations, que o
 * `resetDatabase` preserva.
 */
describe('PrismaLocationsGateway (integração)', () => {
  let prisma: PrismaService;
  let gateway: PrismaLocationsGateway;

  beforeAll(async () => {
    prisma = new PrismaService(validateEnvironment(process.env));
    gateway = new PrismaLocationsGateway(prisma);
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('as migrations gravam os 27 estados, todos com municípios (CA-10)', async () => {
    const states = await gateway.listStates();
    const statesWithoutCities = await prisma.state.count({
      where: { cities: { none: {} } },
    });

    expect(states).toHaveLength(27);
    expect(statesWithoutCities).toBe(0);
    expect(states).toContainEqual({ id: 35, uf: 'SP', name: 'São Paulo' });
  });

  it('liga São Paulo a SP e guarda nomes com apóstrofo como o IBGE (CA-02, CA-10)', async () => {
    await expect(
      prisma.city.findUnique({
        where: { id: 3550308 },
        select: { name: true, state: { select: { uf: true } } },
      }),
    ).resolves.toEqual({ name: 'São Paulo', state: { uf: 'SP' } });
    await expect(
      prisma.city.findUnique({
        where: { id: 2408409 },
        select: { name: true },
      }),
    ).resolves.toEqual({ name: "Olho d'Água do Borges" });
  });

  it('busca sem diferença de maiúsculas e acentos (CA-15)', async () => {
    const cities = await gateway.findCitiesContaining('sao paulo', null);

    expect(cities).toContainEqual({ id: 3550308, name: 'São Paulo', uf: 'SP' });
  });

  it('devolve o código do IBGE como number, que vira JSON (CA-15)', async () => {
    const cities = await gateway.findCitiesContaining('recife', 'PE');

    expect(cities).toEqual([{ id: 2611606, name: 'Recife', uf: 'PE' }]);
    expect(typeof cities[0].id).toBe('number');
    expect(() => JSON.stringify(cities)).not.toThrow();
  });

  it('filtra pelo estado (CA-18)', async () => {
    const cities = await gateway.findCitiesContaining('bom jesus', 'RS');

    expect(cities.length).toBeGreaterThan(0);
    expect(cities.every(({ uf }) => uf === 'RS')).toBe(true);
  });

  it('trata % e _ como texto comum (CA-22)', async () => {
    await expect(gateway.findCitiesContaining('%%', null)).resolves.toEqual([]);
    await expect(gateway.findCitiesContaining('_', null)).resolves.toEqual([]);
  });

  it('devolve 20 cidades, começando pelas que começam com o termo (CA-16, CA-17)', async () => {
    const useCase = new SearchCitiesUseCase(gateway);

    const result = await useCase.execute({ search: 'sa' });
    const paulo = await useCase.execute({ search: 'paulo' });

    expect(result).toHaveLength(20);
    expect(paulo[0].name.startsWith('Paulo')).toBe(true);
  });
});
