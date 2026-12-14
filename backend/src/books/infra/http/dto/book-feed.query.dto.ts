import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Parâmetros do feed. Fora do formato: `VALIDATION_ERROR`. */
export class BookFeedQueryDto {
  @ApiPropertyOptional({
    description:
      'O `nextCursor` de uma resposta anterior. Sem ele, vem a primeira página.',
    example: 'MjAyNi0xMi0xNFQxNTozMDowMC4wMDBafDAxOTNjMWEy',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly cursor?: string;
}
