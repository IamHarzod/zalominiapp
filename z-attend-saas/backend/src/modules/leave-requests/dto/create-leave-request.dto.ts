import { IsNotEmpty, IsString, IsOptional, IsUUID } from 'class-validator';

export class CreateLeaveRequestDto {
  @IsNotEmpty({ message: 'classId không được để trống' })
  @IsUUID('4', { message: 'classId phải là UUID hợp lệ' })
  classId: string;

  @IsOptional()
  @IsString()
  targetDate?: string;

  @IsOptional()
  @IsString()
  leave_date?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  reason_text?: string;

  @IsOptional()
  @IsString()
  evidenceImageUrl?: string;

  @IsOptional()
  @IsString()
  imageBase64?: string;
}
