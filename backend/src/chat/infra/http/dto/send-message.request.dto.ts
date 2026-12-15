import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
export class SendMessageRequestDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 1000,
    description: 'De 1 a 1000 code points Unicode, sem espaços nas pontas.',
  })
  @IsString()
  readonly text!: string;
}
