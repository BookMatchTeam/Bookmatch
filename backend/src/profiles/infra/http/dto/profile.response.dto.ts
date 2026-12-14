import { ApiProperty } from '@nestjs/swagger';

export class GenreResponseDto {
  @ApiProperty({ example: 'poesia' }) readonly id!: string;

  @ApiProperty({ example: 'Poesia' }) readonly name!: string;
}

export class ProfileResponseDto {
  @ApiProperty({ type: String, nullable: true, example: 'Leio no metrô.' })
  readonly bio!: string | null;

  @ApiProperty({ type: [GenreResponseDto] })
  readonly genres!: GenreResponseDto[];
}
