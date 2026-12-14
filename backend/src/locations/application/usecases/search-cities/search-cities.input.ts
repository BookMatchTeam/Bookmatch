export interface SearchCitiesInput {
  /** Parte do nome da cidade, com 2 a 100 caracteres (RN-14). */
  readonly search: string;
  /** Sigla do estado, em maiúsculas ou minúsculas (RN-15). */
  readonly state?: string;
}
