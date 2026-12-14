import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassEnrollment, Classroom, User } from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { HocVienService } from './hoc-vien.service';
import { HocVienController } from './hoc-vien.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ClassEnrollment, Classroom, User]), XacThucModule],
  controllers: [HocVienController],
  providers: [HocVienService],
  exports: [HocVienService],
})
export class HocVienModule {}
