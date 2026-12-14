import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class TaoTruongHocDto {
  @IsNotEmpty({ message: 'Mã trường không được để trống' })
  @IsString()
  @MaxLength(30)
  maTruong: string;

  @IsNotEmpty({ message: 'Tên trường không được để trống' })
  @IsString()
  @MaxLength(200)
  tenTruong: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  diaChi?: string;
}
