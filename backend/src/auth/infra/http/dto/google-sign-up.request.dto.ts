import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsString } from 'class-validator';

export class GoogleSignUpRequestDto {
  @ApiProperty({ example: 'Ana Souza' }) @IsString() readonly name: string;
  @ApiProperty({
    example: 3550308,
    description: 'Código do IBGE da cidade, escolhida em GET /api/cities',
  })
  @IsInt()
  readonly cityId: number;
  @ApiProperty({ example: true }) @IsBoolean() readonly acceptedTerms: boolean;
}

export class GoogleSignUpStateResponseDto {
  @ApiProperty({ example: 'ana@gmail.com' }) readonly email: string;
  @ApiProperty({ example: 'Ana Souza' }) readonly name: string;
  @ApiProperty({ example: '/descobrir' }) readonly from: string;
}
