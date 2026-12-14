import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class TaoCoSoDto {
  @IsNotEmpty({ message: 'Tên cơ sở không được để trống' })
  @IsString()
  tenCoSo: string;

  @IsOptional()
  @IsString()
  diaChi?: string;

  @IsNumber({}, { message: 'Vĩ độ phải là số hợp lệ' })
  @Min(-90)
  @Max(90)
  viDo: number;

  @IsNumber({}, { message: 'Kinh độ phải là số hợp lệ' })
  @Min(-180)
  @Max(180)
  kinhDo: number;

  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(500)
  banKinhMacDinh?: number;
}
