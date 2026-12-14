import { IsNotEmpty, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class TaoHoSoSinhVienDto {
  @IsNotEmpty({ message: 'Vui lòng chọn Trường học' })
  @IsString()
  truongHocId: string;

  @IsOptional()
  @IsString()
  khoaBoMonId?: string;

  @IsNotEmpty({ message: 'Mã số sinh viên không được để trống' })
  @IsString()
  @Length(4, 20, { message: 'MSSV phải có độ dài từ 4 đến 20 ký tự' })
  maSinhVien: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lopHanhChinh?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  khoaHoc?: string;
}
