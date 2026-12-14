import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class TaoKhoaBoMonDto {
  @IsNotEmpty({ message: 'Mã khoa/bộ môn không được để trống' })
  @IsString()
  @MaxLength(40)
  maKhoa: string;

  @IsNotEmpty({ message: 'Tên khoa/bộ môn không được để trống' })
  @IsString()
  @MaxLength(200)
  tenKhoa: string;
}
