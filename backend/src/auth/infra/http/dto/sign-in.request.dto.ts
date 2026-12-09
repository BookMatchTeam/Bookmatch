import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

/**
 * O DTO confere só presença e tipo. O formato do e-mail e as regras da senha
 * não são validados no login: credenciais inválidas respondem
 * `INVALID_CREDENTIALS` (RN-02, RN-03).
 */
export class SignInRequestDto {
  @ApiProperty({ example: 'ana@exemplo.com' })
  @IsString()
  readonly email!: string;

  @ApiProperty({ example: 'Senha@1234' })
  @IsString()
  readonly password!: string;
}
