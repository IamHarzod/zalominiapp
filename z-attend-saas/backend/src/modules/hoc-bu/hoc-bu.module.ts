import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AttendanceRecord,
  AttendanceSession,
  BuoiHocBu,
  Classroom,
  CoSoDayHoc,
  User,
} from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { DiemDanhModule } from '../diem-danh/diem-danh.module';
import { HocBuService } from './hoc-bu.service';
import { HocBuController } from './hoc-bu.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BuoiHocBu,
      Classroom,
      CoSoDayHoc,
      User,
      AttendanceSession,
      AttendanceRecord,
    ]),
    XacThucModule,
    DiemDanhModule,
  ],
  controllers: [HocBuController],
  providers: [HocBuService],
  exports: [HocBuService],
})
export class HocBuModule {}
