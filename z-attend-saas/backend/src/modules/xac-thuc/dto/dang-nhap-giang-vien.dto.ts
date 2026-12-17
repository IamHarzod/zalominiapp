import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class DangNhapGiangVienDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập Email hoặc Số điện thoại.' })
  taiKhoan: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự.' })
  matKhau: string;
}

