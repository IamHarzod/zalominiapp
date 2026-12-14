import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoSoDayHoc, User } from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { CoSoDayHocService } from './co-so-day-hoc.service';
import { CoSoDayHocController } from './co-so-day-hoc.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CoSoDayHoc, User]), XacThucModule],
  controllers: [CoSoDayHocController],
  providers: [CoSoDayHocService],
  exports: [CoSoDayHocService],
})
export class CoSoDayHocModule {}
