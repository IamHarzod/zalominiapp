import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ClassEnrollment,
  Classroom,
  EnrollmentStatus,
  User,
} from '../../entities';
import { ThemGhiDanhDto } from './dto/them-ghi-danh.dto';

@Injectable()
export class HocVienService {
  constructor(
    @InjectRepository(ClassEnrollment)
    private readonly khoGhiDanh: Repository<ClassEnrollment>,
    @InjectRepository(Classroom)
    private readonly khoLopHoc: Repository<Classroom>,
    @InjectRepository(User)
    private readonly khoNguoiDung: Repository<User>,
  ) {}

  async layDanhSachHocVien(
    giangVienId: string,
    boLoc?: { lopHocId?: string; daLienKet?: string; tuKhoa?: string },
  ) {
    const qb = this.khoGhiDanh
      .createQueryBuilder('gd')
      .innerJoinAndSelect('gd.classroom', 'lop')
      .leftJoinAndSelect('gd.student', 'sv')
      .where('lop.lecturerId = :giangVienId', { giangVienId })
      .andWhere('gd.status = :trangThai', {
        trangThai: EnrollmentStatus.ENROLLED,
      })
      .orderBy('gd.enrolledAt', 'DESC');

    if (boLoc?.lopHocId) {
      qb.andWhere('gd.classId = :lopHocId', { lopHocId: boLoc.lopHocId });
    }
    if (boLoc?.daLienKet === 'true') {
      qb.andWhere('gd.studentId IS NOT NULL');
    } else if (boLoc?.daLienKet === 'false') {
      qb.andWhere('gd.studentId IS NULL');
    }

    const danhSach = await qb.getMany();
    const tuKhoa = boLoc?.tuKhoa?.trim().toLowerCase();

    return danhSach
      .map((gd) => {
        const maSinhVien = gd.student?.studentCode || gd.studentCode || '';
        const hoTen = gd.student?.fullName || gd.fullName || 'Học viên';
        const soDienThoai = gd.student?.phoneNumber || gd.phoneNumber || null;
        return {
          ghiDanhId: gd.id,
          sinhVienId: gd.studentId,
          maSinhVien,
          hoTen,
          soDienThoai,
          daLienKetZalo: Boolean(gd.studentId),
          lopHocId: gd.classId,
          maLop: gd.classroom?.code || '',
          tenLop: gd.classroom?.name || '',
          aiRiskScore: gd.aiRiskScore,
          aiRiskLevel: gd.aiRiskLevel,
          ngayGhiDanh: gd.enrolledAt,
        };
      })
      .filter((item) => {
        if (!tuKhoa) return true;
        return (
          item.maSinhVien.toLowerCase().includes(tuKhoa) ||
          item.hoTen.toLowerCase().includes(tuKhoa) ||
          (item.soDienThoai || '').toLowerCase().includes(tuKhoa) ||
          item.maLop.toLowerCase().includes(tuKhoa)
        );
      });
  }

  async themGhiDanh(giangVienId: string, dto: ThemGhiDanhDto) {
    const lopHoc = await this.khoLopHoc.findOne({
      where: { id: dto.lopHocId },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (lopHoc.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền quản lý lớp học này.');
    }

    const maSvChuan = dto.maSinhVien.trim().toUpperCase();
    const daTonTai = await this.khoGhiDanh.findOne({
      where: { classId: dto.lopHocId, studentCode: maSvChuan },
    });
    if (daTonTai) {
      throw new ConflictException(
        `Học viên có MSSV "${maSvChuan}" đã có trong lớp này.`,
      );
    }

    const taiKhoanCoSan = await this.khoNguoiDung.findOne({
      where: { studentCode: maSvChuan },
    });

    const ghiDanhMoi = this.khoGhiDanh.create({
      classId: dto.lopHocId,
      studentId: taiKhoanCoSan ? taiKhoanCoSan.id : null,
      studentCode: maSvChuan,
      fullName: dto.hoTen.trim(),
      phoneNumber: dto.soDienThoai?.trim() || taiKhoanCoSan?.phoneNumber || null,
      status: EnrollmentStatus.ENROLLED,
    });

    return this.khoGhiDanh.save(ghiDanhMoi);
  }

  async xoaGhiDanh(giangVienId: string, ghiDanhId: string) {
    const ghiDanh = await this.khoGhiDanh.findOne({
      where: { id: ghiDanhId },
      relations: { classroom: true },
    });
    if (!ghiDanh) {
      throw new NotFoundException('Không tìm thấy bản ghi ghi danh.');
    }
    if (ghiDanh.classroom?.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền xóa học viên này.');
    }

    await this.khoGhiDanh.remove(ghiDanh);
    return { daXoa: true, id: ghiDanhId };
  }
}
