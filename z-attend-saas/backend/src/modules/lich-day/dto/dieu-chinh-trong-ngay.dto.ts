import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class DieuChinhTrongNgayDto {
  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/, {
    message: 'Giờ bắt đầu phải theo định dạng HH:mm hoặc HH:mm:ss',
  })
  gioBatDau: string;

  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/, {
    message: 'Giờ kết thúc phải theo định dạng HH:mm hoặc HH:mm:ss',
  })
  gioKetThuc: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  maPhong?: string;
}
