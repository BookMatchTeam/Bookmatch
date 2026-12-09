import { ApiProperty } from '@nestjs/swagger';

/** Dados públicos da conta logada. O JWT nunca vai no corpo (RN-10). */
export class SessionResponseDto {
  @ApiProperty({ example: '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10' })
  readonly id!: string;

  @ApiProperty({ example: 'Ana Souza' })
  readonly name!: string;

  @ApiProperty({ example: 'ana@exemplo.com' })
  readonly email!: string;

  @ApiProperty({ example: 'São Paulo' })
  readonly city!: string;

  @ApiProperty({ example: 'SP' })
  readonly state!: string;
}
