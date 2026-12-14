import { ApiProperty } from '@nestjs/swagger';

export class CityResponseDto {
  @ApiProperty({
    example: 3509502,
    description: 'Código do IBGE, com 7 dígitos',
  })
  readonly id!: number;

  @ApiProperty({ example: 'Campinas' })
  readonly name!: string;

  @ApiProperty({ example: 'SP', description: 'Sigla do estado da cidade' })
  readonly uf!: string;
}
