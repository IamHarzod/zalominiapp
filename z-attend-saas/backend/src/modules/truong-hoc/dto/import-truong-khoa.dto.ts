import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class DongImportTruongKhoaDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã trường không được để trống' })
  @MaxLength(30)
  maTruong: string;

  @IsString()
  @IsNotEmpty({ message: 'Tên trường không được để trống' })
  @MaxLength(200)
  tenTruong: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  diaChi?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  maKhoa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tenKhoa?: string;
}

export class ImportTruongKhoaDto {
  @IsArray({ message: 'danhSach phải là một mảng dữ liệu' })
  @ArrayMinSize(1, { message: 'File Excel phải có ít nhất 1 dòng dữ liệu hợp lệ' })
  @ValidateNested({ each: true })
  @Type(() => DongImportTruongKhoaDto)
  danhSach: DongImportTruongKhoaDto[];
}
