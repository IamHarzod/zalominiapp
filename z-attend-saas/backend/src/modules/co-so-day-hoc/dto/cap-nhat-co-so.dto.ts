import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CapNhatCoSoDto {
  @IsOptional()
  @IsString()
  tenCoSo?: string;

  @IsOptional()
  @IsString()
  diaChi?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  viDo?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  kinhDo?: number;

  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(500)
  banKinhMacDinh?: number;
}
