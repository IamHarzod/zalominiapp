import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UserRole } from '../../entities';
import { ClassroomsService } from './classrooms.service';
import { CreateClassroomDto } from './dto/create-classroom.dto';
import { ImportStudentsDto } from './dto/import-students.dto';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { PhanQuyenGuard } from '../xac-thuc/guards/phan-quyen.guard';
import { VaiTro } from '../xac-thuc/decorators/vai-tro.decorator';
import { CurrentUser } from '../xac-thuc/decorators/current-user.decorator';

@Controller('api/v1/classrooms')
@UseGuards(JwtAuthGuard, PhanQuyenGuard)
@VaiTro(UserRole.LECTURER, UserRole.ADMIN)
export class ClassroomsController {
  constructor(private readonly classroomsService: ClassroomsService) {}

  @Get()
  async findAll(@CurrentUser('id') lecturerId: string) {
    const data = await this.classroomsService.findAllByLecturer(lecturerId);
    return { statusCode: HttpStatus.OK, data };
  }

  @Get(':id')
  async layChiTiet(
    @CurrentUser('id') lecturerId: string,
    @Param('id') classId: string,
  ) {
    const data = await this.classroomsService.layChiTiet(lecturerId, classId);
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

  @Patch(':id')
  async capNhat(
    @CurrentUser('id') lecturerId: string,
    @Param('id') classId: string,
    @Body() dto: Partial<CreateClassroomDto>,
  ) {
    const data = await this.classroomsService.capNhat(lecturerId, classId, dto);
    return { statusCode: HttpStatus.OK, data };
  }

  @Delete(':id')
  async xoa(
    @CurrentUser('id') lecturerId: string,
    @Param('id') classId: string,
  ) {
    const data = await this.classroomsService.xoa(lecturerId, classId);
    return { statusCode: HttpStatus.OK, data };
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
