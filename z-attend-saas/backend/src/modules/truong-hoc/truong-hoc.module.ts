import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KhoaBoMon, TruongHoc } from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { TruongHocService } from './truong-hoc.service';
import { TruongHocController } from './truong-hoc.controller';

@Module({
  imports: [TypeOrmModule.forFeature([TruongHoc, KhoaBoMon]), XacThucModule],
  controllers: [TruongHocController],
  providers: [TruongHocService],
  exports: [TruongHocService],
})
export class TruongHocModule {}
