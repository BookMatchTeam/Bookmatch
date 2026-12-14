import { InvalidCityException } from '../../exceptions/invalid-city.exception.js';

/**
 * Cidade onde a pessoa mora: um município do IBGE, com a sigla do seu estado
 * (localidades RN-18).
 */
export class City {
  private constructor(
    readonly id: number,
    readonly name: string,
    readonly uf: string,
  ) {}

  static create(data: { id: number; name: string; uf: string }): City {
    if (!Number.isInteger(data.id) || !/^\d{7}$/.test(String(data.id))) {
      throw new InvalidCityException();
    }

    return new City(data.id, data.name, data.uf);
  }

  equals(other: City): boolean {
    return this.id === other.id;
  }
}
