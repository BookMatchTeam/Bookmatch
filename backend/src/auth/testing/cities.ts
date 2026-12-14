import { City } from '../application/entities/vo/city.vo.js';

/** Municípios do IBGE usados nos testes de `auth`. */
export const SAO_PAULO = City.create({
  id: 3550308,
  name: 'São Paulo',
  uf: 'SP',
});

export const RECIFE = City.create({ id: 2611606, name: 'Recife', uf: 'PE' });

/** Código que não existe em `cities`. */
export const UNKNOWN_CITY_ID = 9999999;
