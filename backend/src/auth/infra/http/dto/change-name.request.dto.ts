import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class ChangeNameRequestDto {
  @ApiProperty({ example: 'Ana Lima', minLength: 2, maxLength: 100 })
  @IsString()
  readonly name!: string;
}
