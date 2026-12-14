import { Module } from '@nestjs/common';
import type { ListStatesGateway } from './application/usecases/list-states/list-states.gateway.js';
import { ListStatesUseCase } from './application/usecases/list-states/list-states.use-case.js';
import type { SearchCitiesGateway } from './application/usecases/search-cities/search-cities.gateway.js';
import { SearchCitiesUseCase } from './application/usecases/search-cities/search-cities.use-case.js';
import { ListStatesController } from './infra/http/list-states.controller.js';
import { SearchCitiesController } from './infra/http/search-cities.controller.js';
import {
  LIST_STATES_GATEWAY,
  SEARCH_CITIES_GATEWAY,
} from './infra/locations.tokens.js';
import { PrismaLocationsGateway } from './infra/persistence/prisma/prisma-locations.gateway.js';

/** Estados e cidades do IBGE (ADR-008 e ADR-009). */
@Module({
  controllers: [ListStatesController, SearchCitiesController],
  providers: [
    { provide: LIST_STATES_GATEWAY, useClass: PrismaLocationsGateway },
    { provide: SEARCH_CITIES_GATEWAY, useClass: PrismaLocationsGateway },
    {
      provide: ListStatesUseCase,
      useFactory: (gateway: ListStatesGateway) =>
        new ListStatesUseCase(gateway),
      inject: [LIST_STATES_GATEWAY],
    },
    {
      provide: SearchCitiesUseCase,
      useFactory: (gateway: SearchCitiesGateway) =>
        new SearchCitiesUseCase(gateway),
      inject: [SEARCH_CITIES_GATEWAY],
    },
  ],
})
export class LocationsModule {}
