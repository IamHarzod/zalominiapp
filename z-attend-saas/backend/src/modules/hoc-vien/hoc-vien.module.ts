import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassEnrollment, Classroom, HoSoSinhVien, User } from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { HocVienService } from './hoc-vien.service';
import { HocVienController } from './hoc-vien.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ClassEnrollment, Classroom, HoSoSinhVien, User]), XacThucModule],
  controllers: [HocVienController],
  providers: [HocVienService],
  exports: [HocVienService],
})
export class HocVienModule {}
