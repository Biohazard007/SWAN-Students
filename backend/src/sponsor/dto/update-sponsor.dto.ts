import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class UpdateSponsorDto {
  @ApiProperty() @IsString() @MaxLength(255) caption: string;
}
