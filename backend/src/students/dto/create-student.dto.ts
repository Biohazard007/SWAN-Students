import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { IsBsDate, IsCalendarDate } from '../../utility/dates';

const trim = Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
const Text = () => (target: any, key: string) => {
  [ApiProperty({ required: false }), IsOptional(), IsString(), MaxLength(255), trim].forEach((d) => d(target, key));
};
const RequiredText = (label: string) => (target: any, key: string) => {
  [ApiProperty(), IsString(), IsNotEmpty({ message: `${label} is required` }), MaxLength(255), trim].forEach((d) => d(target, key));
};
/** An emptied date field means "no date", which is null in the database. */
const emptyToNull = Transform(({ value }) => (value === '' ? null : value));

export class CreateStudentDto {
  @RequiredText('Name') name: string;
  @ApiProperty({ enum: ['Male', 'Female', 'Other'] }) @IsIn(['Male', 'Female', 'Other'], { message: 'Choose a gender' }) sex: string;
  @ApiProperty({ required: false }) @emptyToNull @IsOptional() @IsCalendarDate({ message: 'Enter a valid date of birth' }) birthDate?: string;
  @ApiProperty({ required: false }) @emptyToNull @IsOptional() @IsBsDate({ message: 'Enter the BS date of birth as YYYY-MM-DD' }) birthDateBs?: string;
  @Text() caste?: string;
  @RequiredText('Permanent address') permanentAddress: string;
  @Text() temporaryAddress?: string;
  @RequiredText('School') school: string;
  @RequiredText('Grade') grade: string;
  @Text() majorSubject?: string;
  @Text() disability?: string;

  @Text() fatherName?: string;
  @Text() motherName?: string;
  @Text() fatherProfession?: string;
  @Text() motherProfession?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsInt({ message: 'Siblings must be a whole number' }) @Min(0, { message: 'Siblings cannot be negative' }) @Max(30) noOfSiblings?: number;
  @ApiProperty({ enum: ['', 'Yes', 'No', 'Rent'], required: false }) @IsOptional() @IsIn(['', 'Yes', 'No', 'Rent']) ownHomeOrLand?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() @Min(0) familyExpenditure?: number;

  @Text() recommendedBy?: string;
  @Text() sponsorFullName?: string;
  @ApiProperty({ required: false }) @emptyToNull @IsOptional() @IsCalendarDate({ message: 'Enter a valid sponsorship start date' }) sponsorStartDate?: string;
  @ApiProperty({ required: false }) @emptyToNull @IsOptional() @IsCalendarDate({ message: 'Enter a valid sponsorship end date' }) sponsorEndDate?: string;
  @Text() sponsorWhatsapp?: string;
  @ApiProperty({ required: false }) @trim @ValidateIf((o) => !!o.sponsorEmail) @IsEmail({}, { message: 'Enter only the email address, such as name@example.com' }) sponsorEmail?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber({}, { message: 'Sponsorship amount must be a number' }) @Min(0, { message: 'Sponsorship amount cannot be negative' }) sponsorAmount?: number;
}
