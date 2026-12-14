import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

/** Parâmetros da busca de cidades. Fora do formato: `VALIDATION_ERROR`. */
export class SearchCitiesQueryDto {
  @ApiProperty({
    example: 'camp',
    description:
      'Parte do nome da cidade: de 2 a 100 caracteres, sem contar os espaços das pontas',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  readonly search!: string;

  @ApiPropertyOptional({
    example: 'SP',
    description: 'Sigla do estado, em maiúsculas ou minúsculas',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]{2}$/)
  readonly state?: string;
}
