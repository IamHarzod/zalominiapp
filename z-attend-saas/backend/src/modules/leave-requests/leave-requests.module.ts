import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeaveRequest, Classroom, AttendanceRecord } from '../../entities';
import { AiAssistantModule } from '../ai-assistant/ai-assistant.module';
import { LeaveRequestsService } from './leave-requests.service';
import { LeaveRequestsController } from './leave-requests.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([LeaveRequest, Classroom, AttendanceRecord]),
    AiAssistantModule,
  ],
  controllers: [LeaveRequestsController],
  providers: [LeaveRequestsService],
  exports: [LeaveRequestsService],
})
export class LeaveRequestsModule {}
