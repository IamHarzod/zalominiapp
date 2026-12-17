import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserStatus } from '../../../entities';

export class CapNhatTrangThaiGiangVienDto {
  @IsEnum(UserStatus, { message: 'Trạng thái tài khoản không hợp lệ.' })
  status: UserStatus;
}

export class DatLaiMatKhauAdminDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu mới.' })
  @MinLength(6, { message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' })
  @MaxLength(64)
  newPassword: string;
}

export class DoiMatKhauDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu hiện tại.' })
  oldPassword: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' })
  @MaxLength(64)
  newPassword: string;
}

export class LienKetZaloDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  zaloUserId?: string | null;
}
