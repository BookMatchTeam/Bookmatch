import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';

export class MarkLoanRequestsAsSeenRequestDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    maxItems: 500,
    description:
      'Pedidos que a tela de quem pediu mostrou ao abrir (RN-18). IDs que não são pedidos pendentes do livro são ignorados.',
  })
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID(undefined, { each: true })
  readonly requestIds!: string[];
}
