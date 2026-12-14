import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  BuoiHocBu,
  Classroom,
  CoSoDayHoc,
  PhamViHocBu,
  TrangThaiHocBu,
  User,
} from '../../entities';
import { AttendanceService } from '../diem-danh/attendance.service';
import { TaoBuoiHocBuDto } from './dto/tao-buoi-hoc-bu.dto';
import { CapNhatBuoiHocBuDto } from './dto/cap-nhat-buoi-hoc-bu.dto';

function chuanHoaGio(gio: string): string {
  return gio.length === 5 ? `${gio}:00` : gio;
}

@Injectable()
export class HocBuService {
  constructor(
    @InjectRepository(BuoiHocBu)
    private readonly khoHocBu: Repository<BuoiHocBu>,
    @InjectRepository(Classroom)
    private readonly khoLopHoc: Repository<Classroom>,
    @InjectRepository(CoSoDayHoc)
    private readonly khoCoSo: Repository<CoSoDayHoc>,
    @InjectRepository(User)
    private readonly khoNguoiDung: Repository<User>,
    @InjectRepository(AttendanceSession)
    private readonly khoPhien: Repository<AttendanceSession>,
    @InjectRepository(AttendanceRecord)
    private readonly khoBanGhi: Repository<AttendanceRecord>,
    private readonly attendanceService: AttendanceService,
  ) {}

  async layDanhSach(
    giangVienId: string,
    boLoc?: {
      lopHocId?: string;
      phamVi?: PhamViHocBu;
      trangThai?: TrangThaiHocBu;
    },
  ) {
    const qb = this.khoHocBu
      .createQueryBuilder('hb')
      .innerJoinAndSelect('hb.lopHoc', 'lop')
      .leftJoinAndSelect('hb.coSoDayHoc', 'cs')
      .leftJoinAndSelect('hb.sinhVien', 'sv')
      .leftJoinAndSelect('hb.phienGoc', 'pg')
      .where('hb.giangVienId = :giangVienId', { giangVienId })
      .orderBy('hb.ngayHocBu', 'DESC')
      .addOrderBy('hb.gioBatDau', 'ASC');

    if (boLoc?.lopHocId) {
      qb.andWhere('hb.lopHocId = :lopHocId', { lopHocId: boLoc.lopHocId });
    }
    if (boLoc?.phamVi) {
      qb.andWhere('hb.phamVi = :phamVi', { phamVi: boLoc.phamVi });
    }
    if (boLoc?.trangThai) {
      qb.andWhere('hb.trangThai = :trangThai', { trangThai: boLoc.trangThai });
    }

    return qb.getMany();
  }

  async taoMoi(giangVienId: string, dto: TaoBuoiHocBuDto) {
    const lopHoc = await this.khoLopHoc.findOne({
      where: { id: dto.lopHocId },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (lopHoc.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền tạo học bù cho lớp này.');
    }

    const gioBatDau = chuanHoaGio(dto.gioBatDau);
    const gioKetThuc = chuanHoaGio(dto.gioKetThuc);
    if (gioBatDau >= gioKetThuc) {
      throw new BadRequestException('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
    }

    let sinhVienId: string | null = dto.sinhVienId || null;
    let maSinhVien: string | null = dto.maSinhVien?.trim().toUpperCase() || null;

    if (dto.phamVi === PhamViHocBu.CA_NHAN) {
      if (!sinhVienId && !maSinhVien) {
        throw new BadRequestException(
          'Học bù cá nhân phải chọn sinh viên hoặc nhập MSSV.',
        );
      }
      if (!sinhVienId && maSinhVien) {
        const sv = await this.khoNguoiDung.findOne({
          where: { studentCode: maSinhVien },
        });
        sinhVienId = sv?.id || null;
      } else if (sinhVienId && !maSinhVien) {
        const sv = await this.khoNguoiDung.findOne({ where: { id: sinhVienId } });
        maSinhVien = sv?.studentCode || null;
      }
    }

    const coSoId = dto.coSoId ?? lopHoc.coSoId ?? null;
    if (coSoId) {
      const coSo = await this.khoCoSo.findOne({
        where: { id: coSoId, giangVienId },
      });
      if (!coSo) {
        throw new NotFoundException('Cơ sở dạy học không hợp lệ.');
      }
    }

    const buoiMoi = this.khoHocBu.create({
      lopHocId: dto.lopHocId,
      giangVienId,
      coSoId,
      phamVi: dto.phamVi,
      sinhVienId,
      maSinhVien,
      phienGocId: dto.phienGocId || null,
      ngayHocBu: dto.ngayHocBu,
      gioBatDau,
      gioKetThuc,
      maPhong: dto.maPhong?.trim() || lopHoc.roomCode,
      lyDo: dto.lyDo?.trim() || null,
      trangThai: TrangThaiHocBu.DA_LEN_LICH,
    });

    return this.khoHocBu.save(buoiMoi);
  }

  async capNhat(giangVienId: string, id: string, dto: CapNhatBuoiHocBuDto) {
    const buoi = await this.khoHocBu.findOne({ where: { id } });
    if (!buoi) {
      throw new NotFoundException('Không tìm thấy buổi học bù.');
    }
    if (buoi.giangVienId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền sửa buổi học bù này.');
    }

    if (dto.coSoId !== undefined) buoi.coSoId = dto.coSoId || null;
    if (dto.ngayHocBu !== undefined) buoi.ngayHocBu = dto.ngayHocBu;
    if (dto.gioBatDau !== undefined) buoi.gioBatDau = chuanHoaGio(dto.gioBatDau);
    if (dto.gioKetThuc !== undefined) {
      buoi.gioKetThuc = chuanHoaGio(dto.gioKetThuc);
    }
    if (dto.maPhong !== undefined) buoi.maPhong = dto.maPhong.trim() || null;
    if (dto.lyDo !== undefined) buoi.lyDo = dto.lyDo.trim() || null;
    if (dto.trangThai !== undefined) buoi.trangThai = dto.trangThai;

    return this.khoHocBu.save(buoi);
  }

  /**
   * Mở ca điểm danh QR cho buổi học bù cả lớp (tái sử dụng toàn bộ luồng QR + GPS Snapshot)
   */
  async moDiemDanh(giangVienId: string, id: string) {
    const buoi = await this.khoHocBu.findOne({
      where: { id },
      relations: { lopHoc: true },
    });
    if (!buoi) {
      throw new NotFoundException('Không tìm thấy buổi học bù.');
    }
    if (buoi.giangVienId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền mở ca học bù này.');
    }
    if (buoi.phamVi !== PhamViHocBu.CA_LOP) {
      throw new BadRequestException(
        'Chỉ buổi học bù cả lớp mới cần mở màn chiếu QR điểm danh.',
      );
    }

    const soPhienHienCo = await this.khoPhien.count({
      where: { classId: buoi.lopHocId },
    });

    const ketQuaPhien = await this.attendanceService.startSession(giangVienId, {
      classId: buoi.lopHocId,
      coSoId: buoi.coSoId || undefined,
      buoiHocBuId: buoi.id,
      sessionNumber: soPhienHienCo + 1,
    });

    buoi.trangThai = TrangThaiHocBu.DANG_MO;
    await this.khoHocBu.save(buoi);

    return {
      buoiHocBu: buoi,
      ...ketQuaPhien,
    };
  }

  /**
   * Xác nhận hoàn thành học bù (với CA_NHAN có phienGocId, tự động chuyển ABSENT -> EXCUSED)
   */
  async hoanThanh(giangVienId: string, id: string) {
    const buoi = await this.khoHocBu.findOne({ where: { id } });
    if (!buoi) {
      throw new NotFoundException('Không tìm thấy buổi học bù.');
    }
    if (buoi.giangVienId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền xác nhận buổi học bù này.');
    }

    buoi.trangThai = TrangThaiHocBu.HOAN_THANH;
    await this.khoHocBu.save(buoi);

    let daCapNhatBuoiGoc = false;
    if (
      buoi.phamVi === PhamViHocBu.CA_NHAN &&
      buoi.phienGocId &&
      buoi.sinhVienId
    ) {
      const banGhiGoc = await this.khoBanGhi.findOne({
        where: {
          sessionId: buoi.phienGocId,
          studentId: buoi.sinhVienId,
        },
      });
      if (banGhiGoc) {
        if (banGhiGoc.status === AttendanceStatus.ABSENT) {
          banGhiGoc.status = AttendanceStatus.EXCUSED;
          await this.khoBanGhi.save(banGhiGoc);
          daCapNhatBuoiGoc = true;
        }
      } else {
        await this.khoBanGhi.save(
          this.khoBanGhi.create({
            sessionId: buoi.phienGocId,
            studentId: buoi.sinhVienId,
            clientLat: 0,
            clientLong: 0,
            distanceMeters: 0,
            status: AttendanceStatus.EXCUSED,
          }),
        );
        daCapNhatBuoiGoc = true;
      }
    }

    return {
      buoiHocBu: buoi,
      daCapNhatBuoiGoc,
      message: daCapNhatBuoiGoc
        ? 'Đã hoàn thành học bù và cập nhật buổi vắng gốc sang Có phép.'
        : 'Đã xác nhận hoàn thành buổi học bù.',
    };
  }

  async huy(giangVienId: string, id: string) {
    const buoi = await this.khoHocBu.findOne({ where: { id } });
    if (!buoi) {
      throw new NotFoundException('Không tìm thấy buổi học bù.');
    }
    if (buoi.giangVienId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền hủy buổi học bù này.');
    }
    buoi.trangThai = TrangThaiHocBu.DA_HUY;
    await this.khoHocBu.save(buoi);
    return { daHuy: true, id };
  }
}
