import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString } from 'class-validator';

export class GoogleSignUpRequestDto {
  @ApiProperty({ example: 'Ana Souza' }) @IsString() readonly name: string;
  @ApiProperty({ example: 'São Paulo' }) @IsString() readonly city: string;
  @ApiProperty({ example: 'SP' }) @IsString() readonly state: string;
  @ApiProperty({ example: true }) @IsBoolean() readonly acceptedTerms: boolean;
}

export class GoogleSignUpStateResponseDto {
  @ApiProperty({ example: 'ana@gmail.com' }) readonly email: string;
  @ApiProperty({ example: 'Ana Souza' }) readonly name: string;
  @ApiProperty({ example: '/descobrir' }) readonly from: string;
}
