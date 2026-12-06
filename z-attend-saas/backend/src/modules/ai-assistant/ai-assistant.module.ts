import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Classroom,
  ClassEnrollment,
  AttendanceSession,
  AttendanceRecord,
} from '../../entities';
import { AiAssistantService } from './ai-assistant.service';
import { AiAssistantController } from './ai-assistant.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Classroom,
      ClassEnrollment,
      AttendanceSession,
      AttendanceRecord,
    ]),
  ],
  controllers: [AiAssistantController],
  providers: [AiAssistantService],
  exports: [AiAssistantService],
})
export class AiAssistantModule {}
