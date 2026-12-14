import type { City } from '../entities/vo/city.vo.js';

/**
 * Lê um município da tabela `cities`, que pertence ao domínio `locations`
 * (ADR-009). Usado pelos casos de uso de cadastro.
 */
export interface CityLookupGateway {
  /** O município com esse código do IBGE, ou `null` se não existir. */
  findCityById(id: number): Promise<City | null>;
}
