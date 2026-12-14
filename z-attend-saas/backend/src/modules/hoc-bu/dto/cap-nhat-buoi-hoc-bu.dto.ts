import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { TrangThaiHocBu } from '../../../entities';

export class CapNhatBuoiHocBuDto {
  @IsOptional()
  @IsString()
  coSoId?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  ngayHocBu?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  gioBatDau?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  gioKetThuc?: string;

  @IsOptional()
  @IsString()
  maPhong?: string;

  @IsOptional()
  @IsString()
  lyDo?: string;

  @IsOptional()
  @IsEnum(TrangThaiHocBu)
  trangThai?: TrangThaiHocBu;
}
