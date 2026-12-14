import { IsNotEmpty, IsUUID, IsString, IsOptional, IsEnum } from 'class-validator';
import { AttendanceStatus } from '../../../entities';

export class ManualCheckInDto {
  @IsNotEmpty({ message: 'sessionId không được để trống' })
  @IsUUID('4')
  sessionId: string;

  @IsNotEmpty({ message: 'studentCode (MSSV) không được để trống' })
  @IsString()
  studentCode: string;

  @IsOptional()
  @IsEnum(AttendanceStatus)
  status?: AttendanceStatus;
}
