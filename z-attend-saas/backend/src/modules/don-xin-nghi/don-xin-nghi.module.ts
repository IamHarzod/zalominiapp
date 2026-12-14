import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeaveRequest, Classroom, AttendanceRecord } from '../../entities';
import { TroLyAiModule } from '../tro-ly-ai/tro-ly-ai.module';
import { LeaveRequestsService } from './leave-requests.service';
import { LeaveRequestsController } from './leave-requests.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([LeaveRequest, Classroom, AttendanceRecord]),
    TroLyAiModule,
  ],
  controllers: [LeaveRequestsController],
  providers: [LeaveRequestsService],
  exports: [LeaveRequestsService],
})
export class DonXinNghiModule {}
