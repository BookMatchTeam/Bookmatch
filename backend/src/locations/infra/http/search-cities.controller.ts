import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SearchCitiesUseCase } from '../../application/usecases/search-cities/search-cities.use-case.js';
import { ApiErrorResponse } from '../../../shared/infra/http/api-error-response.js';
import { CityResponseDto } from './dto/city.response.dto.js';
import { SearchCitiesQueryDto } from './dto/search-cities.query.dto.js';
import { LOCATIONS_CACHE_CONTROL } from './locations-cache.js';

@ApiTags('locations')
@Controller('cities')
export class SearchCitiesController {
  constructor(private readonly searchCities: SearchCitiesUseCase) {}

  @Get()
  @Header('Cache-Control', LOCATIONS_CACHE_CONTROL)
  @ApiOperation({
    summary: 'Busca cidades pelo nome',
    description:
      'Pública: não exige sessão. Devolve até 20 cidades cujo nome contém o ' +
      'termo, sem diferença de maiúsculas e acentos. As que começam com o ' +
      'termo vêm primeiro; depois, a ordem é pelo nome e pela sigla.',
  })
  @ApiOkResponse({ type: CityResponseDto, isArray: true })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    type: ApiErrorResponse,
    description:
      '`VALIDATION_ERROR`: termo ausente, curto ou longo, ou sigla fora do formato',
  })
  search(@Query() query: SearchCitiesQueryDto): Promise<CityResponseDto[]> {
    return this.searchCities.execute(query);
  }
}
