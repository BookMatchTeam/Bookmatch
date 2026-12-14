import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListStatesUseCase } from '../../application/usecases/list-states/list-states.use-case.js';
import { StateResponseDto } from './dto/state.response.dto.js';
import { LOCATIONS_CACHE_CONTROL } from './locations-cache.js';

@ApiTags('locations')
@Controller('states')
export class ListStatesController {
  constructor(private readonly listStates: ListStatesUseCase) {}

  @Get()
  @Header('Cache-Control', LOCATIONS_CACHE_CONTROL)
  @ApiOperation({
    summary: 'Lista os 27 estados, em ordem de nome',
    description: 'Pública: não exige sessão.',
  })
  @ApiOkResponse({ type: StateResponseDto, isArray: true })
  list(): Promise<StateResponseDto[]> {
    return this.listStates.execute();
  }
}
