import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
export class RequestLoanRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readonly bookId!: string;
}
