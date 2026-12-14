import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { PhamViHocBu } from '../../../entities';

export class TaoBuoiHocBuDto {
  @IsNotEmpty({ message: 'Vui lòng chọn lớp học phần' })
  @IsString()
  lopHocId: string;

  @IsOptional()
  @IsString()
  coSoId?: string;

  @IsEnum(PhamViHocBu, { message: 'Phạm vi phải là CA_LOP hoặc CA_NHAN' })
  phamVi: PhamViHocBu;

  @IsOptional()
  @IsString()
  sinhVienId?: string;

  @IsOptional()
  @IsString()
  maSinhVien?: string;

  @IsOptional()
  @IsString()
  phienGocId?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Ngày học bù phải theo định dạng YYYY-MM-DD',
  })
  ngayHocBu: string;

  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  gioBatDau: string;

  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  gioKetThuc: string;

  @IsOptional()
  @IsString()
  maPhong?: string;

  @IsOptional()
  @IsString()
  lyDo?: string;
}
