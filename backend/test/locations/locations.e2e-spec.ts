import {
  LIST_STATES_GATEWAY,
  SEARCH_CITIES_GATEWAY,
} from '../../src/locations/infra/locations.tokens.js';
import { InMemoryLocationsDatabase } from '../../src/locations/testing/in-memory-locations-database.js';
import { createTestApp, type TestApp } from '../support/test-app.js';

describe('Localidades (e2e)', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    const database = new InMemoryLocationsDatabase();
    testApp = await createTestApp({
      overrides: [
        { provide: LIST_STATES_GATEWAY, useValue: database },
        { provide: SEARCH_CITIES_GATEWAY, useValue: database },
      ],
    });
  });

  afterEach(async () => {
    await testApp.app.close();
  });

  function searchCities(query: Record<string, string>) {
    return testApp.request({ method: 'GET', url: '/api/cities', query });
  }

  describe('GET /api/states', () => {
    it('lista os estados em ordem de nome, sem sessão nem header do cliente (CA-13, CA-14)', async () => {
      const response = await testApp.request({
        method: 'GET',
        url: '/api/states',
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['cache-control']).toBe('public, max-age=86400');
      expect(response.json()).toEqual([
        { id: 12, uf: 'AC', name: 'Acre' },
        { id: 22, uf: 'PI', name: 'Piauí' },
        { id: 24, uf: 'RN', name: 'Rio Grande do Norte' },
        { id: 43, uf: 'RS', name: 'Rio Grande do Sul' },
        { id: 35, uf: 'SP', name: 'São Paulo' },
      ]);
    });
  });

  describe('GET /api/cities', () => {
    it('busca sem diferença de acentos, sem sessão nem header do cliente (CA-13, CA-15)', async () => {
      const response = await searchCities({ search: 'sao paulo' });

      expect(response.statusCode).toBe(200);
      expect(response.headers['cache-control']).toBe('public, max-age=86400');
      expect(response.json()).toEqual([
        { id: 3550308, name: 'São Paulo', uf: 'SP' },
      ]);
    });

    it('põe as cidades que começam com o termo antes das demais (CA-16)', async () => {
      const response = await searchCities({ search: 'paulo' });

      expect(response.json()).toEqual([
        { id: 4314100, name: 'Paulo Bento', uf: 'RS' },
        { id: 3550308, name: 'São Paulo', uf: 'SP' },
      ]);
    });

    it('filtra pelo estado, aceitando a sigla em minúsculas (CA-18)', async () => {
      const response = await searchCities({ search: 'bom jesus', state: 'rs' });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        { id: 4302303, name: 'Bom Jesus', uf: 'RS' },
      ]);
    });

    it.each([
      ['sigla que não existe (CA-19)', { search: 'bom jesus', state: 'XX' }],
      ['curingas do SQL como texto (CA-22)', { search: '%%' }],
      ['nenhuma cidade com o termo (CA-23)', { search: 'xyzw' }],
    ])('responde 200 com lista vazia: %s', async (_case, query) => {
      const response = await searchCities(query);

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([]);
    });

    it('encontra nomes com apóstrofo', async () => {
      const response = await searchCities({ search: "d'água" });

      expect(response.json()).toEqual([
        { id: 2408409, name: "Olho d'Água do Borges", uf: 'RN' },
      ]);
    });

    it.each([
      ['sem termo', {}],
      ['termo com 1 caractere', { search: 'a' }],
      ['termo com 1 caractere entre espaços', { search: ' a ' }],
      ['termo com 101 caracteres', { search: 'a'.repeat(101) }],
      ['sigla com número', { search: 'camp', state: 'S1' }],
      ['sigla com 1 letra', { search: 'camp', state: 'S' }],
      ['sigla com 3 letras', { search: 'camp', state: 'SPA' }],
    ])(
      'responde 422 VALIDATION_ERROR: %s (CA-20, CA-21)',
      async (_case, query) => {
        const response = await searchCities(query);

        expect(response.statusCode).toBe(422);
        expect(response.json()).toMatchObject({
          statusCode: 422,
          code: 'VALIDATION_ERROR',
        });
      },
    );
  });
});
