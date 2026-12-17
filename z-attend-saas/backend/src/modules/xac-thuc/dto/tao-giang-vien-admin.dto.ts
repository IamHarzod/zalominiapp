import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../../entities';

export class TaoGiangVienAdminDto {
  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống.' })
  @MaxLength(150)
  fullName: string;

  @IsEmail({}, { message: 'Email không đúng định dạng.' })
  @MaxLength(150)
  email: string;

  @IsString()
  @Matches(/^(0|\+84)[0-9]{8,10}$/, {
    message: 'Số điện thoại không đúng định dạng Việt Nam.',
  })
  phoneNumber: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự.' })
  @MaxLength(64)
  password: string;

  @IsOptional()
  @IsString()
  truongHocId?: string;

  @IsOptional()
  @IsString()
  khoaBoMonId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  lecturerCode?: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'Vai trò không hợp lệ.' })
  role?: UserRole.LECTURER | UserRole.ADMIN;
}
