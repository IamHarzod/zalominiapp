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
  HoSoSinhVien,
  User,
} from '../../entities';
import { ThemGhiDanhDto } from './dto/them-ghi-danh.dto';
import { CapNhatGhiDanhDto } from './dto/cap-nhat-ghi-danh.dto';

@Injectable()
export class HocVienService {
  constructor(
    @InjectRepository(ClassEnrollment)
    private readonly khoGhiDanh: Repository<ClassEnrollment>,
    @InjectRepository(Classroom)
    private readonly khoLopHoc: Repository<Classroom>,
    @InjectRepository(HoSoSinhVien)
    private readonly khoHoSoSinhVien: Repository<HoSoSinhVien>,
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

  async capNhatGhiDanh(
    giangVienId: string,
    ghiDanhId: string,
    dto: CapNhatGhiDanhDto,
  ) {
    const ghiDanh = await this.khoGhiDanh.findOne({
      where: { id: ghiDanhId },
      relations: { classroom: true, student: true },
    });
    if (!ghiDanh) {
      throw new NotFoundException('Không tìm thấy bản ghi ghi danh.');
    }
    if (ghiDanh.classroom?.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa học viên này.');
    }

    const lopDichId = dto.lopHocId?.trim() || ghiDanh.classId;
    if (lopDichId !== ghiDanh.classId) {
      const lopDich = await this.khoLopHoc.findOne({ where: { id: lopDichId } });
      if (!lopDich) {
        throw new NotFoundException('Không tìm thấy lớp học phần đích.');
      }
      if (lopDich.lecturerId !== giangVienId) {
        throw new ForbiddenException('Bạn không có quyền chuyển học viên sang lớp này.');
      }
    }

    const mssvHienTai = (ghiDanh.student?.studentCode || ghiDanh.studentCode || '').toUpperCase();
    const mssvMoi =
      dto.maSinhVien !== undefined && dto.maSinhVien.trim()
        ? dto.maSinhVien.trim().toUpperCase()
        : mssvHienTai;

    // Kiểm tra trùng (classId, studentCode) trong lớp đích
    if (mssvMoi && (lopDichId !== ghiDanh.classId || mssvMoi !== ghiDanh.studentCode)) {
      const biTrung = await this.khoGhiDanh.findOne({
        where: { classId: lopDichId, studentCode: mssvMoi },
      });
      if (biTrung && biTrung.id !== ghiDanh.id) {
        throw new ConflictException(
          `MSSV "${mssvMoi}" đã tồn tại trong lớp học phần đích.`,
        );
      }
    }

    ghiDanh.classId = lopDichId;
    if (mssvMoi) {
      ghiDanh.studentCode = mssvMoi;
    }
    if (dto.hoTen !== undefined && dto.hoTen.trim()) {
      ghiDanh.fullName = dto.hoTen.trim();
    }
    if (dto.soDienThoai !== undefined) {
      ghiDanh.phoneNumber = dto.soDienThoai.trim() || null;
    }

    // Nếu học viên đã liên kết tài khoản Zalo -> đồng bộ MSSV và Họ tên trên User + HoSoSinhVien
    if (ghiDanh.studentId) {
      const user = await this.khoNguoiDung.findOne({
        where: { id: ghiDanh.studentId },
      });
      if (user) {
        if (mssvMoi && mssvMoi !== user.studentCode) {
          if (ghiDanh.hoSoSinhVienId) {
            const hoSo = await this.khoHoSoSinhVien.findOne({
              where: { id: ghiDanh.hoSoSinhVienId },
            });
            if (hoSo) {
              const trungHoSo = await this.khoHoSoSinhVien.findOne({
                where: { truongHocId: hoSo.truongHocId, maSinhVien: mssvMoi },
              });
              if (trungHoSo && trungHoSo.id !== hoSo.id) {
                throw new ConflictException(
                  `MSSV "${mssvMoi}" đã thuộc về sinh viên khác trong cùng trường.`,
                );
              }
              hoSo.maSinhVien = mssvMoi;
              await this.khoHoSoSinhVien.save(hoSo);
            }
          } else if (user.truongHocId) {
            const hoSoMacDinh = await this.khoHoSoSinhVien.findOne({
              where: { nguoiDungId: user.id, laMacDinh: true },
            });
            if (hoSoMacDinh) {
              const trungHoSo = await this.khoHoSoSinhVien.findOne({
                where: { truongHocId: hoSoMacDinh.truongHocId, maSinhVien: mssvMoi },
              });
              if (trungHoSo && trungHoSo.id !== hoSoMacDinh.id) {
                throw new ConflictException(
                  `MSSV "${mssvMoi}" đã thuộc về sinh viên khác trong cùng trường.`,
                );
              }
              hoSoMacDinh.maSinhVien = mssvMoi;
              await this.khoHoSoSinhVien.save(hoSoMacDinh);
            }
          }
          user.studentCode = mssvMoi;
        }
        if (dto.hoTen !== undefined && dto.hoTen.trim()) {
          user.fullName = dto.hoTen.trim();
        }
        await this.khoNguoiDung.save(user);
      }
    }

    return this.khoGhiDanh.save(ghiDanh);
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
