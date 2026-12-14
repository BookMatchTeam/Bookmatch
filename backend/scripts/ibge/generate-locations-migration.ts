/**
 * Gera a migration que popula `states` e `cities` com os estados e municípios
 * da API de localidades do IBGE (spec `localidades-ibge`, RN-01 a RN-10).
 *
 * Uso, dentro de `backend/`: `npm run locations:generate-migration`.
 *
 * Só este script fala com o IBGE (RN-02). Ele roda direto com o Node, que
 * executa TypeScript, e por isso não importa outros arquivos do projeto.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const IBGE_STATES_URL =
  'https://servicodados.ibge.gov.br/api/v1/localidades/estados';

export function ibgeCitiesUrl(stateId: number): string {
  return `${IBGE_STATES_URL}/${stateId}/municipios`;
}

const REQUEST_TIMEOUT_MS = 30_000;
const EXPECTED_STATES = 27;
const MAX_ROWS_PER_INSERT = 500;
const STATE_NAME_MAX_LENGTH = 50;
const CITY_NAME_MAX_LENGTH = 100;

export interface IbgeState {
  readonly id: number;
  readonly sigla: string;
  readonly nome: string;
}

export interface IbgeCity {
  readonly id: number;
  readonly nome: string;
}

/** Cada estado com os municípios que o endpoint dele devolveu (RN-03). */
export type IbgeLocations = readonly {
  readonly state: IbgeState;
  readonly cities: readonly IbgeCity[];
}[];

class IbgeRequestError extends Error {}

async function getJson(
  fetchFn: typeof fetch,
  url: string,
  timeoutMs: number,
): Promise<unknown> {
  let response: Response;

  try {
    response = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === 'TimeoutError';

    throw new IbgeRequestError(
      timedOut
        ? `${url} não respondeu em ${timeoutMs} ms.`
        : `${url} falhou: ${error instanceof Error ? error.message : String(error)}.`,
      { cause: error },
    );
  }

  if (response.status !== 200) {
    throw new IbgeRequestError(`${url} respondeu ${response.status}.`);
  }

  const body: unknown = await response.json();

  if (!Array.isArray(body)) {
    throw new IbgeRequestError(`${url} não devolveu uma lista.`);
  }

  return body;
}

/**
 * Busca os estados e, um estado por vez, os municípios de cada um. Usa só os
 * campos da RN-01: o estado do município é o do endpoint (RN-03).
 */
export async function fetchIbgeLocations(
  fetchFn: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<IbgeLocations> {
  const states = (await getJson(fetchFn, IBGE_STATES_URL, timeoutMs)) as {
    id: number;
    sigla: string;
    nome: string;
  }[];
  const locations = [];

  for (const { id, sigla, nome } of states) {
    const cities = (await getJson(fetchFn, ibgeCitiesUrl(id), timeoutMs)) as {
      id: number;
      nome: string;
    }[];

    locations.push({
      state: { id, sigla, nome },
      cities: cities.map((city) => ({ id: city.id, nome: city.nome })),
    });
  }

  return locations;
}

function hasDigits(value: unknown, digits: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    String(value).length === digits
  );
}

function nameLength(value: unknown): number {
  return typeof value === 'string' ? [...value.trim()].length : 0;
}

/** Lista todos os problemas dos dados recebidos (RN-08). Vazia se válidos. */
export function validateLocations(locations: IbgeLocations): string[] {
  const problems: string[] = [];
  const seenStateIds = new Set<unknown>();
  const seenUfs = new Set<unknown>();
  const seenCityIds = new Set<unknown>();

  if (locations.length !== EXPECTED_STATES) {
    problems.push(
      `A lista de estados tem ${locations.length} itens; o esperado é ${EXPECTED_STATES}.`,
    );
  }

  for (const { state, cities } of locations) {
    if (!hasDigits(state.id, 2)) {
      problems.push(`Código de estado inválido: ${JSON.stringify(state.id)}.`);
    } else if (seenStateIds.has(state.id)) {
      problems.push(`O código de estado ${state.id} se repete.`);
    }
    seenStateIds.add(state.id);

    if (typeof state.sigla !== 'string' || !/^[A-Z]{2}$/.test(state.sigla)) {
      problems.push(
        `Sigla de estado inválida: ${JSON.stringify(state.sigla)}.`,
      );
    } else if (seenUfs.has(state.sigla)) {
      problems.push(`A sigla de estado ${state.sigla} se repete.`);
    }
    seenUfs.add(state.sigla);

    const stateNameLength = nameLength(state.nome);
    if (stateNameLength < 1 || stateNameLength > STATE_NAME_MAX_LENGTH) {
      problems.push(
        `Nome do estado ${JSON.stringify(state.id)} inválido: deve ter de 1 a ${STATE_NAME_MAX_LENGTH} caracteres.`,
      );
    }

    if (cities.length === 0) {
      problems.push(
        `O estado ${String(state.sigla)} (${String(state.id)}) não tem municípios.`,
      );
    }

    for (const city of cities) {
      if (!hasDigits(city.id, 7)) {
        problems.push(
          `Código de município inválido: ${JSON.stringify(city.id)}.`,
        );
      } else if (seenCityIds.has(city.id)) {
        problems.push(`O código de município ${city.id} se repete.`);
      }
      seenCityIds.add(city.id);

      const cityNameLength = nameLength(city.nome);
      if (cityNameLength < 1 || cityNameLength > CITY_NAME_MAX_LENGTH) {
        problems.push(
          `Nome do município ${JSON.stringify(city.id)} inválido: deve ter de 1 a ${CITY_NAME_MAX_LENGTH} caracteres.`,
        );
      }
    }
  }

  return problems;
}

/** Texto SQL entre aspas simples, com apóstrofo e barra invertida escapados. */
function sqlString(value: string): string {
  return `'${value.trim().replaceAll('\\', '\\\\').replaceAll("'", "''")}'`;
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];

  for (let start = 0; start < items.length; start += size) {
    chunks.push(items.slice(start, start + size));
  }

  return chunks;
}

function upsert(
  table: string,
  columns: readonly string[],
  rows: readonly string[],
): string[] {
  const columnList = columns.map((column) => `\`${column}\``).join(', ');
  const updates = columns
    .slice(1)
    .map((column) => `\`${column}\` = VALUES(\`${column}\`)`)
    .join(', ');

  return chunk(rows, MAX_ROWS_PER_INSERT).map(
    (batch) =>
      `INSERT INTO \`${table}\` (${columnList}) VALUES\n` +
      batch.map((row) => `  ${row}`).join(',\n') +
      `\nON DUPLICATE KEY UPDATE ${updates};`,
  );
}

/**
 * Monta o SQL da migration: linhas em ordem de código, em lotes de até 500
 * (RN-07), com atualização dos códigos existentes e sem apagar nada (RN-09,
 * RN-10).
 */
export function buildLocationsMigrationSql(
  locations: IbgeLocations,
  generatedAt: Date,
): string {
  const states = locations
    .map(({ state }) => state)
    .sort((a, b) => a.id - b.id);
  const cities = locations
    .flatMap(({ state, cities: stateCities }) =>
      stateCities.map((city) => ({ ...city, stateId: state.id })),
    )
    .sort((a, b) => a.id - b.id);

  const header = [
    '-- Estados e municípios do IBGE (docs/specs/localidades-ibge/spec.md).',
    `-- Fonte: ${IBGE_STATES_URL}`,
    `-- Gerada em ${generatedAt.toISOString()} por scripts/ibge/generate-locations-migration.ts.`,
    `-- ${states.length} estados e ${cities.length} municípios. Não edite: gere uma nova migration.`,
  ];

  return (
    [
      header.join('\n'),
      ...upsert(
        'states',
        ['id', 'uf', 'name'],
        states.map(
          ({ id, sigla, nome }) =>
            `(${id}, ${sqlString(sigla)}, ${sqlString(nome)})`,
        ),
      ),
      ...upsert(
        'cities',
        ['id', 'name', 'state_id'],
        cities.map(
          ({ id, nome, stateId }) => `(${id}, ${sqlString(nome)}, ${stateId})`,
        ),
      ),
    ].join('\n\n') + '\n'
  );
}

/** Data e hora em UTC no formato das pastas de migration do Prisma. */
function migrationTimestamp(date: Date): string {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
}

export interface GenerateLocationsMigrationOptions {
  readonly fetchFn: typeof fetch;
  readonly now: Date;
  readonly migrationsDir: string;
  readonly writeMigration: (path: string, content: string) => Promise<void>;
}

/** Busca, valida e só então grava a migration (RN-08). */
export async function generateLocationsMigration(
  options: GenerateLocationsMigrationOptions,
): Promise<{ path: string; states: number; cities: number }> {
  const locations = await fetchIbgeLocations(options.fetchFn);
  const problems = validateLocations(locations);

  if (problems.length > 0) {
    throw new Error(
      `Os dados do IBGE têm problemas:\n- ${problems.join('\n- ')}`,
    );
  }

  const path = join(
    options.migrationsDir,
    `${migrationTimestamp(options.now)}_populate_ibge_locations`,
    'migration.sql',
  );

  await options.writeMigration(
    path,
    buildLocationsMigrationSql(locations, options.now),
  );

  return {
    path,
    states: locations.length,
    cities: locations.reduce((total, { cities }) => total + cities.length, 0),
  };
}

async function main(): Promise<void> {
  const backendDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

  try {
    const result = await generateLocationsMigration({
      fetchFn: fetch,
      now: new Date(),
      migrationsDir: join(backendDir, 'prisma', 'migrations'),
      writeMigration: async (path, content) => {
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, content, { encoding: 'utf8', flag: 'wx' });
      },
    });

    console.log(
      `Migration gravada em ${result.path}: ${result.states} estados e ${result.cities} municípios.`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
