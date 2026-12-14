import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { ListStatesGateway } from '../../../application/usecases/list-states/list-states.gateway.js';
import type { StateOutput } from '../../../application/usecases/list-states/list-states.output.js';
import type { SearchCitiesGateway } from '../../../application/usecases/search-cities/search-cities.gateway.js';
import type { CityOutput } from '../../../application/usecases/search-cities/search-cities.output.js';

type CityRow = { id: bigint | number; name: string; uf: string };

/** Escapa os curingas do `LIKE` com `!`, o caractere de escape da busca. */
function escapeLike(term: string): string {
  return term.replace(/[!%_]/g, (character) => `!${character}`);
}

@Injectable()
export class PrismaLocationsGateway
  implements ListStatesGateway, SearchCitiesGateway
{
  constructor(private readonly prisma: PrismaService) {}

  listStates(): Promise<StateOutput[]> {
    return this.prisma.state.findMany({
      select: { id: true, uf: true, name: true },
    });
  }

  /**
   * A ordenação `utf8mb4_unicode_ci` das tabelas faz o `LIKE` ignorar
   * maiúsculas e acentos (RN-11). O termo vai como parâmetro.
   */
  async findCitiesContaining(
    term: string,
    uf: string | null,
  ): Promise<CityOutput[]> {
    const pattern = `%${escapeLike(term)}%`;

    const rows = await this.prisma.$queryRaw<CityRow[]>`
      SELECT c.id, c.name, s.uf
      FROM cities c
      JOIN states s ON s.id = c.state_id
      WHERE c.name LIKE ${pattern} ESCAPE '!'
        AND (${uf} IS NULL OR s.uf = ${uf})
    `;

    // No $queryRaw, o driver do MariaDB devolve INT UNSIGNED como bigint, que
    // o JSON da resposta não serializa. O código do IBGE cabe em um number.
    return rows.map(({ id, name, uf: cityUf }) => ({
      id: Number(id),
      name,
      uf: cityUf,
    }));
  }
}
