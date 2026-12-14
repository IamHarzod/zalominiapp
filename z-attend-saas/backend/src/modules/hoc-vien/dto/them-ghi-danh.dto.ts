import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ThemGhiDanhDto {
  @IsNotEmpty({ message: 'Vui lòng chọn lớp học phần' })
  @IsString()
  lopHocId: string;

  @IsNotEmpty({ message: 'Mã số sinh viên không được để trống' })
  @IsString()
  maSinhVien: string;

  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  @IsString()
  hoTen: string;

  @IsOptional()
  @IsString()
  soDienThoai?: string;
}
