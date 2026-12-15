import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Classroom,
  ClassEnrollment,
  CoSoDayHoc,
  EnrollmentStatus,
  User,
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
    @InjectRepository(CoSoDayHoc)
    private readonly khoCoSo: Repository<CoSoDayHoc>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAllByLecturer(lecturerId: string) {
    return this.classroomRepository.find({
      where: { lecturerId },
      relations: {
        coSoDayHoc: true,
        truongHoc: true,
        khoaBoMon: true,
        enrollments: { student: true },
        danhSachLichDay: true,
        sessions: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async layChiTiet(lecturerId: string, classId: string) {
    const lopHoc = await this.classroomRepository.findOne({
      where: { id: classId },
      relations: {
        coSoDayHoc: true,
        enrollments: { student: true },
        danhSachLichDay: true,
        sessions: true,
      },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (lopHoc.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền truy cập lớp học này.');
    }
    return lopHoc;
  }

  async create(lecturerId: string, dto: CreateClassroomDto) {
    const gv = await this.userRepository.findOne({ where: { id: lecturerId } });
    let viDoMacDinh = dto.defaultLat ?? 10.7769;
    let kinhDoMacDinh = dto.defaultLong ?? 106.7009;
    let banKinh = dto.allowedRadius ?? 50;
    let coSoId: string | null = null;

    if (dto.coSoId) {
      const coSo = await this.khoCoSo.findOne({ where: { id: dto.coSoId } });
      const hopLe =
        coSo &&
        (coSo.giangVienId === lecturerId ||
          (gv?.truongHocId && coSo.truongHocId === gv.truongHocId));
      if (!hopLe) {
        throw new NotFoundException('Không tìm thấy cơ sở dạy học hợp lệ trong trường của bạn.');
      }
      coSoId = coSo.id;
      viDoMacDinh = Number(coSo.viDo);
      kinhDoMacDinh = Number(coSo.kinhDo);
      banKinh = dto.allowedRadius ?? coSo.banKinhMacDinh;
    }

    const truongHocId =
      dto.truongHocId !== undefined
        ? dto.truongHocId || null
        : gv?.truongHocId || null;

    // Nếu giảng viên để trống khoaBoMonId -> Môn chung / Đại cương toàn trường (null)
    const khoaBoMonId =
      dto.khoaBoMonId !== undefined
        ? dto.khoaBoMonId || null
        : !dto.truongHocId || dto.truongHocId === gv?.truongHocId
          ? gv?.khoaBoMonId || null
          : null;

    const classroom = this.classroomRepository.create({
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      roomCode: dto.roomCode.trim(),
      coSoId,
      truongHocId,
      khoaBoMonId,
      defaultLat: Number(viDoMacDinh),
      defaultLong: Number(kinhDoMacDinh),
      allowedRadius: banKinh,
      totalSessions: dto.totalSessions ?? 15,
      lecturerId,
    });
    return this.classroomRepository.save(classroom);
  }

  async capNhat(
    lecturerId: string,
    classId: string,
    dto: Partial<CreateClassroomDto>,
  ) {
    const lopHoc = await this.classroomRepository.findOne({
      where: { id: classId },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (lopHoc.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa lớp học này.');
    }

    if (dto.code !== undefined) lopHoc.code = dto.code.trim().toUpperCase();
    if (dto.name !== undefined) lopHoc.name = dto.name.trim();
    if (dto.roomCode !== undefined) lopHoc.roomCode = dto.roomCode.trim();
    if (dto.totalSessions !== undefined) lopHoc.totalSessions = dto.totalSessions;
    if (dto.allowedRadius !== undefined) lopHoc.allowedRadius = dto.allowedRadius;
    if (dto.truongHocId !== undefined) {
      lopHoc.truongHocId = dto.truongHocId || null;
      if (dto.khoaBoMonId === undefined) {
        lopHoc.khoaBoMonId = null;
      }
    }
    if (dto.khoaBoMonId !== undefined) {
      lopHoc.khoaBoMonId = dto.khoaBoMonId || null;
    }

    if (dto.coSoId !== undefined) {
      if (dto.coSoId) {
        const coSo = await this.khoCoSo.findOne({
          where: { id: dto.coSoId, giangVienId: lecturerId },
        });
        if (!coSo) {
          throw new NotFoundException('Không tìm thấy cơ sở dạy học.');
        }
        lopHoc.coSoId = coSo.id;
        lopHoc.defaultLat = Number(coSo.viDo);
        lopHoc.defaultLong = Number(coSo.kinhDo);
      } else {
        lopHoc.coSoId = null;
      }
    }
    if (dto.defaultLat !== undefined) lopHoc.defaultLat = Number(dto.defaultLat);
    if (dto.defaultLong !== undefined) {
      lopHoc.defaultLong = Number(dto.defaultLong);
    }

    return this.classroomRepository.save(lopHoc);
  }

  async xoa(lecturerId: string, classId: string) {
    const lopHoc = await this.classroomRepository.findOne({
      where: { id: classId },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (lopHoc.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền xóa lớp học này.');
    }
    await this.classroomRepository.remove(lopHoc);
    return { daXoa: true, id: classId };
  }

  /**
   * Import danh sách Excel vào class_enrollments:
   * - Nếu MSSV chưa mở Zalo Mini App -> lưu student_id = NULL, lưu student_code/full_name/phone_number.
   * - Khi sinh viên bind MSSV lần đầu, AuthService tự động gắn student_id vào bản ghi này.
   */
  async importStudents(
    lecturerId: string,
    classId: string,
    students: ImportStudentItemDto[],
  ) {
    const classroom = await this.classroomRepository.findOne({
      where: { id: classId },
    });
    if (!classroom) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (classroom.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền quản lý lớp học này.');
    }

    let importedCount = 0;
    for (const item of students) {
      const maSv = String(item.studentCode || '').trim().toUpperCase();
      if (!maSv) continue;

      const taiKhoanCoSan = await this.userRepository.findOne({
        where: { studentCode: maSv },
      });

      const daTonTai = await this.enrollmentRepository.findOne({
        where: { classId, studentCode: maSv },
      });
      if (!daTonTai) {
        await this.enrollmentRepository.save(
          this.enrollmentRepository.create({
            classId,
            studentId: taiKhoanCoSan ? taiKhoanCoSan.id : null,
            studentCode: maSv,
            fullName:
              item.fullName?.trim() ||
              taiKhoanCoSan?.fullName ||
              `Sinh viên ${maSv}`,
            phoneNumber:
              item.phoneNumber?.trim() || taiKhoanCoSan?.phoneNumber || null,
            status: EnrollmentStatus.ENROLLED,
          }),
        );
        importedCount++;
      }
    }

    return { importedCount, totalSubmitted: students.length };
  }
}
