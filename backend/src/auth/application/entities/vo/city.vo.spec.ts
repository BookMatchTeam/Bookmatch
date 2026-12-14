import { InvalidCityException } from '../../exceptions/invalid-city.exception.js';
import { City } from './city.vo.js';

describe('City', () => {
  it('guarda o código do IBGE, o nome e a sigla do estado', () => {
    const city = City.create({ id: 3550308, name: 'São Paulo', uf: 'SP' });

    expect(city.id).toBe(3550308);
    expect(city.name).toBe('São Paulo');
    expect(city.uf).toBe('SP');
  });

  it.each([
    ['com 6 dígitos', 355030],
    ['com 8 dígitos', 35503080],
    ['decimal', 3550308.5],
    ['negativo', -3550308],
  ])('rejeita código %s', (_, id) => {
    expect(() => City.create({ id, name: 'São Paulo', uf: 'SP' })).toThrow(
      InvalidCityException,
    );
  });

  it('compara pelo código', () => {
    const city = City.create({ id: 3550308, name: 'São Paulo', uf: 'SP' });

    expect(
      city.equals(City.create({ id: 3550308, name: 'São Paulo', uf: 'SP' })),
    ).toBe(true);
    expect(
      city.equals(City.create({ id: 3509502, name: 'Campinas', uf: 'SP' })),
    ).toBe(false);
  });
});
