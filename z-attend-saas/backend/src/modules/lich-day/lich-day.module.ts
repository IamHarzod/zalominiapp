import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BuoiHocBu, Classroom, CoSoDayHoc, LichDay } from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { LichDayService } from './lich-day.service';
import { LichDayController } from './lich-day.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([LichDay, Classroom, CoSoDayHoc, BuoiHocBu]),
    XacThucModule,
  ],
  controllers: [LichDayController],
  providers: [LichDayService],
  exports: [LichDayService],
})
export class LichDayModule {}
