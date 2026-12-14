/**
 * Estados e cidades só mudam por migration: um dia de cache é aceitável
 * depois de uma atualização (RN-17).
 */
export const LOCATIONS_CACHE_CONTROL = 'public, max-age=86400';
