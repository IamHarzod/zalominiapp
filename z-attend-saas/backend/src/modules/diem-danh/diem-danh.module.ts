import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AttendanceSession,
  AttendanceRecord,
  Classroom,
  ClassEnrollment,
  CoSoDayHoc,
  User,
} from '../../entities';
import { AttendanceService } from './attendance.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceGateway } from './attendance.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AttendanceSession,
      AttendanceRecord,
      Classroom,
      ClassEnrollment,
      CoSoDayHoc,
      User,
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService, AttendanceGateway],
  exports: [AttendanceService, AttendanceGateway],
})
export class DiemDanhModule {}
