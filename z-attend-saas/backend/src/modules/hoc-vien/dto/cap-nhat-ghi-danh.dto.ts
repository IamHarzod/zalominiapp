import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CapNhatGhiDanhDto {
  @IsOptional()
  @IsString()
  lopHocId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  maSinhVien?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  hoTen?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  soDienThoai?: string;
}
