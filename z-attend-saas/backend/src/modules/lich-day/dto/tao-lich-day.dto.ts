import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class TaoLichDayDto {
  @IsNotEmpty({ message: 'Vui lòng chọn lớp học phần' })
  @IsString()
  lopHocId: string;

  @IsOptional()
  @IsString()
  coSoId?: string;

  @IsInt({ message: 'Thứ trong tuần phải là số nguyên (2-8)' })
  @Min(2)
  @Max(8)
  thuTrongTuan: number;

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
  maPhong?: string;

  @IsOptional()
  @IsString()
  hieuLucTu?: string;

  @IsOptional()
  @IsString()
  hieuLucDen?: string;

  @IsOptional()
  @IsBoolean()
  dangHoatDong?: boolean;
}
