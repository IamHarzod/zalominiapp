import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';

export class CreateClassroomDto {
  @IsNotEmpty({ message: 'Mã lớp không được để trống' })
  @IsString()
  code: string;

  @IsNotEmpty({ message: 'Tên môn học không được để trống' })
  @IsString()
  name: string;

  @IsNotEmpty({ message: 'Mã phòng học không được để trống' })
  @IsString()
  roomCode: string;

  @IsOptional()
  @IsString()
  truongHocId?: string;

  @IsOptional()
  @IsString()
  khoaBoMonId?: string;

  @IsOptional()
  @IsString()
  coSoId?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  defaultLat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  defaultLong?: number;

  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(500)
  allowedRadius?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  totalSessions?: number;
}
