import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional, IsString, Matches } from 'class-validator';

/**
 * Campos de texto do `multipart/form-data`. O DTO confere só presença e
 * tipo. As regras de cada dado (RN-01 a RN-04) ficam nos value objects.
 */
export class CreateBookRequestDto {
  @ApiProperty({ example: 'Macunaíma', maxLength: 200 })
  @IsString()
  readonly title!: string;

  @ApiProperty({ example: 'Mário de Andrade', maxLength: 150 })
  @IsString()
  readonly author!: string;

  @ApiProperty({ enum: ['LIKE_NEW', 'GOOD', 'WORN', 'ANNOTATED'] })
  @IsString()
  readonly condition!: string;

  @ApiProperty({
    description: 'Repetido uma vez por forma: de 1 a 3, sem repetir.',
    type: [String],
    enum: ['LOAN', 'TRADE', 'DONATION'],
    example: ['LOAN', 'TRADE'],
  })
  // Um campo enviado uma vez chega como texto; repetido, como lista.
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? [value] : value,
  )
  @IsArray()
  @IsString({ each: true })
  readonly shareTypes!: string[];

  @ApiPropertyOptional({
    description: 'Só com LOAN: 15, 21 ou 30.',
    enum: ['15', '21', '30'],
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,3}$/)
  readonly loanDays?: string;
}
