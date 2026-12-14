export interface SignUpRequest {
  name: string
  email: string
  password: string
  /** Código do IBGE da cidade escolhida na lista. */
  cityId: number
  acceptedTerms: true
}

export interface SignUpResponse {
  email: string
}
