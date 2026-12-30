import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UpdateReportCardDto {
  @ApiProperty({ example: '2081' }) @IsString() @Matches(/^\d{4}$/, { message: 'Enter the year as four digits, such as 2081' }) year: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(255) semester?: string;
}
