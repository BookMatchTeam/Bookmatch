import { ApiProperty } from '@nestjs/swagger';

export class BookPhotoResponseDto {
  @ApiProperty({ example: '0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f' })
  readonly id!: string;

  @ApiProperty({ enum: ['COVER', 'PAGES', 'DETAIL'] })
  readonly role!: string;

  @ApiProperty({ example: 1200 })
  readonly width!: number;

  @ApiProperty({ example: 1600 })
  readonly height!: number;

  @ApiProperty({
    description: 'Endereço da rota de foto, relativo à raiz da API.',
    example:
      '/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f',
  })
  readonly url!: string;
}

export class BookResponseDto {
  @ApiProperty({ example: '0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90' })
  readonly id!: string;

  @ApiProperty({ example: 'Macunaíma' })
  readonly title!: string;

  @ApiProperty({ example: 'Mário de Andrade' })
  readonly author!: string;

  @ApiProperty({ enum: ['LIKE_NEW', 'GOOD', 'WORN', 'ANNOTATED'] })
  readonly condition!: string;

  @ApiProperty({
    description: 'Sempre na ordem LOAN, TRADE, DONATION.',
    enum: ['LOAN', 'TRADE', 'DONATION'],
    isArray: true,
  })
  readonly shareTypes!: string[];

  @ApiProperty({ type: Number, nullable: true, example: 21 })
  readonly loanDays!: number | null;

  @ApiProperty({ enum: ['AVAILABLE', 'PAUSED', 'LENT'] })
  readonly status!: string;

  @ApiProperty({
    type: [BookPhotoResponseDto],
    description: 'Na ordem COVER, PAGES, DETAIL.',
  })
  readonly photos!: BookPhotoResponseDto[];

  @ApiProperty({ example: '2026-12-14T15:30:00.000Z' })
  readonly createdAt!: string;
}
