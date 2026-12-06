import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ClassroomsService } from './classrooms.service';
import { CreateClassroomDto } from './dto/create-classroom.dto';
import { ImportStudentsDto } from './dto/import-students.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('api/v1/classrooms')
@UseGuards(JwtAuthGuard)
export class ClassroomsController {
  constructor(private readonly classroomsService: ClassroomsService) {}

  @Get()
  async findAll(@CurrentUser('id') lecturerId: string) {
    const data = await this.classroomsService.findAllByLecturer(lecturerId);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') lecturerId: string,
    @Body() dto: CreateClassroomDto,
  ) {
    const data = await this.classroomsService.create(lecturerId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Post(':id/import-students')
  @HttpCode(HttpStatus.OK)
  async importStudents(
    @CurrentUser('id') lecturerId: string,
    @Param('id') classId: string,
    @Body() dto: ImportStudentsDto,
  ) {
    const data = await this.classroomsService.importStudents(
      lecturerId,
      classId,
      dto.students,
    );
    return { statusCode: HttpStatus.OK, data };
  }
}
