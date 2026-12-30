import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class MergeSponsorsDto {
  /** Exact spellings as stored, spaces included. */
  @ApiProperty() @ArrayNotEmpty() @ArrayMaxSize(50) @IsString({ each: true }) from: string[];
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'Sponsor name is required' })
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  to: string;
}
