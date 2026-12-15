import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
export class LikeTradeBookRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readonly bookId!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Curtida que abriu a estante de troca; o match usa essa curtida.',
  })
  @IsOptional()
  @IsUUID()
  readonly replyToLikeId?: string;
}
