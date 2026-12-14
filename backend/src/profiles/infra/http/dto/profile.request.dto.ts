import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsDefined, IsString, ValidateIf } from 'class-validator';

export class ProfileRequestDto {
  @ApiProperty({ type: String, nullable: true, maxLength: 300 })
  @IsDefined()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  readonly bio!: string | null;

  @ApiProperty({ type: [String], maxItems: 5, uniqueItems: true })
  @IsArray()
  @IsString({ each: true })
  readonly genreIds!: string[];
}
