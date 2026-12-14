import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Họ và tên phải có ít nhất 2 ký tự' })
  @MaxLength(150)
  fullName?: string;

  @IsOptional()
  @IsString()
  truongHocId?: string;

  @IsOptional()
  @IsString()
  khoaBoMonId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  schoolName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  administrativeClass?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  cohort?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
