import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { Role, ROLES } from '../../auth/access';

const PASSWORD = { message: 'Use at least 10 characters for the password' };

export class UserLoginDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(255) username: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(255) password: string;
}

export class ChangePassword {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(255) oldPassword: string;
  // bcrypt ignores everything after 72 bytes.
  @ApiProperty() @IsString() @MinLength(10, PASSWORD) @MaxLength(72) newPassword: string;
}

export class TeamMemberDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[a-zA-Z0-9._-]{3,50}$/, { message: 'Username needs 3 to 50 letters, numbers, dots, dashes or underscores' })
  username: string;
  @ApiProperty() @IsString() @MinLength(10, PASSWORD) @MaxLength(72) password: string;
  @ApiProperty() @IsString() @IsNotEmpty({ message: 'Name is required' }) @MaxLength(255) name: string;
  @ApiProperty() @ValidateIf((o) => !!o.email) @IsEmail({}, { message: 'Enter a valid email address' }) email?: string;
  @ApiProperty() @IsOptional() @IsString() @MaxLength(50) phone?: string;
  @ApiProperty({ enum: ROLES }) @IsIn(ROLES) role: Role;
}

export class CreateAdminDto extends TeamMemberDto {
  @ApiProperty() @IsString() secretKey: string;
  @IsOptional() role: Role;
}

export class UpdateMemberDto {
  @ApiProperty({ enum: ROLES }) @IsOptional() @IsIn(ROLES) role?: Role;
  @ApiProperty() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiProperty() @IsOptional() @IsString() @MinLength(10, PASSWORD) @MaxLength(72) newPassword?: string;
}
