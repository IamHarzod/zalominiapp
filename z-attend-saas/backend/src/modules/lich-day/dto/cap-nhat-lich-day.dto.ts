import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CapNhatLichDayDto {
  @IsOptional()
  @IsString()
  coSoId?: string;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(8)
  thuTrongTuan?: number;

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
  @IsBoolean()
  dangHoatDong?: boolean;
}
