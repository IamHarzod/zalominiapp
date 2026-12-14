import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Classroom, ClassEnrollment, CoSoDayHoc, User } from '../../entities';
import { XacThucModule } from '../xac-thuc/xac-thuc.module';
import { ClassroomsService } from './classrooms.service';
import { ClassroomsController } from './classrooms.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Classroom, ClassEnrollment, CoSoDayHoc, User]),
    XacThucModule,
  ],
  controllers: [ClassroomsController],
  providers: [ClassroomsService],
  exports: [ClassroomsService],
})
export class LopHocModule {}
