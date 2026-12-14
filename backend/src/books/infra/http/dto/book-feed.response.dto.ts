import { ApiProperty, OmitType } from '@nestjs/swagger';
import { BookResponseDto } from './book.response.dto.js';

export class FeedBookOwnerResponseDto {
  @ApiProperty({ example: '0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10' })
  readonly id!: string;

  @ApiProperty({ description: 'Nome completo do dono.', example: 'Ana Souza' })
  readonly name!: string;
}

/** Livro do feed: o formato de `GET /api/me/books`, sem `status` e com o dono. */
export class FeedBookResponseDto extends OmitType(BookResponseDto, [
  'status',
] as const) {
  @ApiProperty({ type: FeedBookOwnerResponseDto })
  readonly owner!: FeedBookOwnerResponseDto;
}

export class BookFeedResponseDto {
  @ApiProperty({
    type: [FeedBookResponseDto],
    description: 'De 0 a 10 livros, do mais novo para o mais antigo.',
  })
  readonly items!: FeedBookResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cursor da próxima página; `null` na última.',
    example: 'MjAyNi0xMi0xNFQxNTozMDowMC4wMDBafDAxOTNjMWEy',
  })
  readonly nextCursor!: string | null;
}
