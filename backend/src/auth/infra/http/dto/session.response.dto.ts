import { ApiProperty } from '@nestjs/swagger';

/** Município do IBGE onde a pessoa mora. */
export class SessionCityResponseDto {
  @ApiProperty({ example: 3550308, description: 'Código do IBGE' })
  readonly id!: number;

  @ApiProperty({ example: 'São Paulo' })
  readonly name!: string;

  @ApiProperty({ example: 'SP', description: 'Sigla do estado da cidade' })
  readonly uf!: string;
}

/** Dados públicos da conta logada. O JWT nunca vai no corpo (RN-10). */
export class SessionResponseDto {
  @ApiProperty({
    example: true,
    description: 'Ainda não viu o convite para completar o perfil',
  })
  readonly profilePromptPending!: boolean;

  @ApiProperty({ example: '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10' })
  readonly id!: string;

  @ApiProperty({ example: 'Ana Souza' })
  readonly name!: string;

  @ApiProperty({ example: 'ana@exemplo.com' })
  readonly email!: string;

  @ApiProperty({ type: SessionCityResponseDto })
  readonly city!: SessionCityResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example:
      '/api/users/0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10/profile-photo/0193a3b2-9d10-7c2e-8f11-3c7d2e9f5a21',
    description:
      'Endereço da foto de perfil atual, relativo à raiz da API, ou null sem foto',
  })
  readonly photoUrl!: string | null;
}
