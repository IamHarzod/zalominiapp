import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Classroom,
  ClassEnrollment,
  EnrollmentStatus,
  User,
  UserRole,
  UserStatus,
} from '../../entities';
import { CreateClassroomDto } from './dto/create-classroom.dto';
import { ImportStudentItemDto } from './dto/import-students.dto';

@Injectable()
export class ClassroomsService {
  constructor(
    @InjectRepository(Classroom)
    private readonly classroomRepository: Repository<Classroom>,
    @InjectRepository(ClassEnrollment)
    private readonly enrollmentRepository: Repository<ClassEnrollment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAllByLecturer(lecturerId: string) {
    return this.classroomRepository.find({
      where: { lecturerId },
      relations: { enrollments: { student: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async create(lecturerId: string, dto: CreateClassroomDto) {
    const classroom = this.classroomRepository.create({
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      roomCode: dto.roomCode.trim(),
      defaultLat: dto.defaultLat,
      defaultLong: dto.defaultLong,
      allowedRadius: dto.allowedRadius ?? 50,
      totalSessions: dto.totalSessions ?? 15,
      lecturerId,
    });
    return this.classroomRepository.save(classroom);
  }

  async importStudents(
    lecturerId: string,
    classId: string,
    students: ImportStudentItemDto[],
  ) {
    const classroom = await this.classroomRepository.findOne({ where: { id: classId } });
    if (!classroom) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (classroom.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền quản lý lớp học này.');
    }

    let importedCount = 0;
    for (const item of students) {
      const code = String(item.studentCode || '').trim().toUpperCase();
      if (!code) continue;

      let student = await this.userRepository.findOne({ where: { studentCode: code } });
      if (!student) {
        student = this.userRepository.create({
          zaloUserId: `pending_${code}_${Date.now()}`,
          studentCode: code,
          fullName: item.fullName?.trim() || `Sinh viên ${code}`,
          phoneNumber: item.phoneNumber?.trim() || null,
          role: UserRole.STUDENT,
          status: UserStatus.PENDING,
        });
        student = await this.userRepository.save(student);
      }

      const existing = await this.enrollmentRepository.findOne({
        where: { classId, studentId: student.id },
      });
      if (!existing) {
        await this.enrollmentRepository.save(
          this.enrollmentRepository.create({
            classId,
            studentId: student.id,
            status: EnrollmentStatus.ENROLLED,
          }),
        );
        importedCount++;
      }
    }

    return { importedCount, totalSubmitted: students.length };
  }
}
