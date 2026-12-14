/** Estado do IBGE, como `GET /api/states` devolve. */
export interface State {
  id: number
  uf: string
  name: string
}

/** Município do IBGE com a sigla do estado, como `GET /api/cities` devolve. */
export interface City {
  id: number
  name: string
  uf: string
}
