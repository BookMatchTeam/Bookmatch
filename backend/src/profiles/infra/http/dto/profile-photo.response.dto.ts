import { ApiProperty } from '@nestjs/swagger';

/** Foto de perfil atual depois da troca (RN-15). */
export class ProfilePhotoResponseDto {
  @ApiProperty({
    example:
      '/api/users/0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10/profile-photo/0193a3b2-9d10-7c2e-8f11-3c7d2e9f5a21',
    description: 'Endereço da foto, relativo à raiz da API',
  })
  readonly photoUrl!: string;
}
