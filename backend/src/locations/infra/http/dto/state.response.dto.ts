import { ApiProperty } from '@nestjs/swagger';

export class StateResponseDto {
  @ApiProperty({ example: 35, description: 'Código do IBGE, com 2 dígitos' })
  readonly id!: number;

  @ApiProperty({ example: 'SP' })
  readonly uf!: string;

  @ApiProperty({ example: 'São Paulo' })
  readonly name!: string;
}
