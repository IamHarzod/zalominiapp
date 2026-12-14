import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  ClassEnrollment,
  Classroom,
  HoSoSinhVien,
  KhoaBoMon,
  TruongHoc,
  User,
} from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { HoSoSinhVienService } from './ho-so-sinh-vien.service';
import { HoSoSinhVienController } from './ho-so-sinh-vien.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      HoSoSinhVien,
      User,
      TruongHoc,
      KhoaBoMon,
      Classroom,
      ClassEnrollment,
    ]),
    XacThucModule,
  ],
  controllers: [HoSoSinhVienController],
  providers: [HoSoSinhVienService],
  exports: [HoSoSinhVienService],
})
export class HoSoSinhVienModule {}
