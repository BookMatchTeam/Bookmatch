import {
  buildLocationsMigrationSql,
  fetchIbgeLocations,
  generateLocationsMigration,
  IBGE_STATES_URL,
  ibgeCitiesUrl,
  validateLocations,
  type IbgeLocations,
} from './generate-locations-migration.js';

const GENERATED_AT = new Date('2026-12-14T12:30:45.000Z');

/** 27 estados válidos, cada um com um município. */
function validLocations(): IbgeLocations[number][] {
  return Array.from({ length: 27 }, (_, index) => {
    const id = 11 + index;
    const uf = String.fromCharCode(
      65 + Math.floor(index / 26),
      65 + (index % 26),
    );

    return {
      state: { id, sigla: uf, nome: `Estado ${uf}` },
      cities: [{ id: id * 100_000 + 1, nome: `Cidade ${uf}` }],
    };
  });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** `fetch` falso que responde a partir das localidades informadas. */
function fakeFetch(locations: IbgeLocations) {
  const requested: string[] = [];
  const fetchFn = async (input: string | URL | Request) => {
    const url = String(input);
    requested.push(url);

    if (url === IBGE_STATES_URL) {
      return jsonResponse(
        locations.map(({ state }) => ({ ...state, regiao: { id: 1 } })),
      );
    }

    const entry = locations.find(
      ({ state }) => ibgeCitiesUrl(state.id) === url,
    );
    return entry === undefined
      ? jsonResponse({ message: 'não encontrado' }, 404)
      : jsonResponse(entry.cities);
  };

  return { fetchFn: fetchFn as typeof fetch, requested };
}

describe('buildLocationsMigrationSql', () => {
  it('grava estados e municípios em ordem de código, com upsert', () => {
    const sql = buildLocationsMigrationSql(
      [
        {
          state: { id: 35, sigla: 'SP', nome: 'São Paulo' },
          cities: [
            { id: 3550308, nome: 'São Paulo' },
            { id: 3509502, nome: 'Campinas' },
          ],
        },
        {
          state: { id: 12, sigla: 'AC', nome: 'Acre' },
          cities: [{ id: 1200401, nome: 'Rio Branco' }],
        },
      ],
      GENERATED_AT,
    );

    expect(sql).toContain('2026-12-14T12:30:45.000Z');
    expect(sql).toContain(
      "INSERT INTO `states` (`id`, `uf`, `name`) VALUES\n  (12, 'AC', 'Acre'),\n  (35, 'SP', 'São Paulo')\n" +
        'ON DUPLICATE KEY UPDATE `uf` = VALUES(`uf`), `name` = VALUES(`name`);',
    );
    expect(sql).toContain(
      "INSERT INTO `cities` (`id`, `name`, `state_id`) VALUES\n  (1200401, 'Rio Branco', 12),\n  (3509502, 'Campinas', 35),\n  (3550308, 'São Paulo', 35)\n" +
        'ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `state_id` = VALUES(`state_id`);',
    );
    expect(sql).not.toMatch(/\bDELETE\b/i);
  });

  it('escapa apóstrofos e barras invertidas nos nomes', () => {
    const sql = buildLocationsMigrationSql(
      [
        {
          state: { id: 24, sigla: 'RN', nome: 'Rio Grande do Norte' },
          cities: [
            { id: 2408409, nome: "Olho d'Água do Borges" },
            { id: 2499999, nome: 'Barra\\Invertida' },
          ],
        },
      ],
      GENERATED_AT,
    );

    expect(sql).toContain("'Olho d''Água do Borges'");
    expect(sql).toContain("'Barra\\\\Invertida'");
  });

  it('divide os municípios em INSERTs de no máximo 500 linhas', () => {
    const cities = Array.from({ length: 1001 }, (_, index) => ({
      id: 3500000 + index,
      nome: `Cidade ${index}`,
    }));
    const sql = buildLocationsMigrationSql(
      [{ state: { id: 35, sigla: 'SP', nome: 'São Paulo' }, cities }],
      GENERATED_AT,
    );

    const inserts = sql
      .split('INSERT INTO `cities`')
      .slice(1)
      .map((statement) => statement.split(';')[0]);

    expect(inserts).toHaveLength(3);
    expect(
      inserts.map((statement) => statement.match(/\n {2}\(/g)?.length),
    ).toEqual([500, 500, 1]);
  });
});

describe('validateLocations', () => {
  it('aceita 27 estados com municípios válidos', () => {
    expect(validateLocations(validLocations())).toEqual([]);
  });

  it('exige exatamente 27 estados', () => {
    const problems = validateLocations(validLocations().slice(1));

    expect(problems).toContain(
      'A lista de estados tem 26 itens; o esperado é 27.',
    );
  });

  it('recusa um estado sem municípios', () => {
    const locations = validLocations();
    locations[3] = { ...locations[3], cities: [] };

    expect(validateLocations(locations)).toContain(
      `O estado ${locations[3].state.sigla} (${locations[3].state.id}) não tem municípios.`,
    );
  });

  it('recusa códigos repetidos', () => {
    const locations = validLocations();
    locations[1] = {
      ...locations[1],
      cities: [{ id: locations[0].cities[0].id, nome: 'Repetida' }],
    };
    locations[2] = {
      ...locations[2],
      state: { ...locations[2].state, id: 11 },
    };

    const problems = validateLocations(locations);

    expect(problems).toContain(
      `O código de município ${locations[0].cities[0].id} se repete.`,
    );
    expect(problems).toContain('O código de estado 11 se repete.');
  });

  it('lista todos os campos fora do formato', () => {
    const locations = validLocations();
    locations[0] = {
      state: { id: 123, sigla: 'ro', nome: ' ' },
      cities: [
        { id: 110001, nome: 'Seis Dígitos' },
        { id: 1100015, nome: 'x'.repeat(101) },
        { id: '1100023' as unknown as number, nome: 'Texto' },
      ],
    };

    expect(validateLocations(locations)).toEqual([
      'Código de estado inválido: 123.',
      'Sigla de estado inválida: "ro".',
      'Nome do estado 123 inválido: deve ter de 1 a 50 caracteres.',
      'Código de município inválido: 110001.',
      'Nome do município 1100015 inválido: deve ter de 1 a 100 caracteres.',
      'Código de município inválido: "1100023".',
    ]);
  });
});

describe('fetchIbgeLocations', () => {
  it('busca os estados e os municípios de cada estado pelo endpoint do estado', async () => {
    const locations = validLocations().slice(0, 2);
    const { fetchFn, requested } = fakeFetch(locations);

    const result = await fetchIbgeLocations(fetchFn);

    expect(requested).toEqual([
      IBGE_STATES_URL,
      ibgeCitiesUrl(locations[0].state.id),
      ibgeCitiesUrl(locations[1].state.id),
    ]);
    expect(result).toEqual(locations);
  });

  it('liga o município ao estado do endpoint, mesmo com microrregião nula', async () => {
    const fetchFn = (async (input: string | URL | Request) =>
      String(input) === IBGE_STATES_URL
        ? jsonResponse([{ id: 51, sigla: 'MT', nome: 'Mato Grosso' }])
        : jsonResponse([
            {
              id: 5101837,
              nome: 'Boa Esperança do Norte',
              microrregiao: null,
              'regiao-imediata': null,
            },
          ])) as typeof fetch;

    const [entry] = await fetchIbgeLocations(fetchFn);

    expect(entry.state.sigla).toBe('MT');
    expect(entry.cities).toEqual([
      { id: 5101837, nome: 'Boa Esperança do Norte' },
    ]);
  });

  it('falha com a URL e o status quando o IBGE não responde 200', async () => {
    const locations = validLocations().slice(0, 1);
    const { fetchFn } = fakeFetch(locations);
    const failing = (async (input: string | URL | Request) =>
      String(input) === IBGE_STATES_URL
        ? fetchFn(input)
        : jsonResponse({}, 503)) as typeof fetch;

    await expect(fetchIbgeLocations(failing)).rejects.toThrow(
      `${ibgeCitiesUrl(locations[0].state.id)} respondeu 503.`,
    );
  });

  it('falha com a URL quando a requisição passa do tempo limite', async () => {
    const hanging = ((_input: string | URL | Request, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(init.signal?.reason),
        );
      })) as typeof fetch;

    await expect(fetchIbgeLocations(hanging, 10)).rejects.toThrow(
      `${IBGE_STATES_URL} não respondeu em 10 ms.`,
    );
  });
});

describe('generateLocationsMigration', () => {
  it('grava a migration na pasta com data e hora e devolve as contagens', async () => {
    const { fetchFn } = fakeFetch(validLocations());
    const writes: { path: string; content: string }[] = [];

    const result = await generateLocationsMigration({
      fetchFn,
      now: GENERATED_AT,
      migrationsDir: '/repo/prisma/migrations',
      writeMigration: async (path, content) => {
        writes.push({ path, content });
      },
    });

    expect(writes).toHaveLength(1);
    expect(writes[0].path).toBe(
      '/repo/prisma/migrations/20261214123045_populate_ibge_locations/migration.sql',
    );
    expect(writes[0].content).toContain('INSERT INTO `states`');
    expect(result).toEqual({ path: writes[0].path, states: 27, cities: 27 });
  });

  it('não grava nada quando a validação encontra problemas', async () => {
    const { fetchFn } = fakeFetch(validLocations().slice(1));
    const writeMigration = vi.fn();

    await expect(
      generateLocationsMigration({
        fetchFn,
        now: GENERATED_AT,
        migrationsDir: '/repo/prisma/migrations',
        writeMigration,
      }),
    ).rejects.toThrow('A lista de estados tem 26 itens; o esperado é 27.');
    expect(writeMigration).not.toHaveBeenCalled();
  });

  it('não grava nada quando uma requisição falha', async () => {
    const failing = (async () => jsonResponse({}, 500)) as typeof fetch;
    const writeMigration = vi.fn();

    await expect(
      generateLocationsMigration({
        fetchFn: failing,
        now: GENERATED_AT,
        migrationsDir: '/repo/prisma/migrations',
        writeMigration,
      }),
    ).rejects.toThrow(`${IBGE_STATES_URL} respondeu 500.`);
    expect(writeMigration).not.toHaveBeenCalled();
  });
});
