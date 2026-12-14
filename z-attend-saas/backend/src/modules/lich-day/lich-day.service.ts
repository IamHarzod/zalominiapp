import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BuoiHocBu,
  Classroom,
  CoSoDayHoc,
  LichDay,
  TrangThaiHocBu,
} from '../../entities';
import {
  layNgayHienTaiVN,
  layThuHienTaiVN,
} from '../../common/utils/mui-gio.util';
import { TaoLichDayDto } from './dto/tao-lich-day.dto';
import { CapNhatLichDayDto } from './dto/cap-nhat-lich-day.dto';

function chuanHoaGio(gio: string): string {
  return gio.length === 5 ? `${gio}:00` : gio;
}

@Injectable()
export class LichDayService {
  constructor(
    @InjectRepository(LichDay)
    private readonly khoLichDay: Repository<LichDay>,
    @InjectRepository(Classroom)
    private readonly khoLopHoc: Repository<Classroom>,
    @InjectRepository(CoSoDayHoc)
    private readonly khoCoSo: Repository<CoSoDayHoc>,
    @InjectRepository(BuoiHocBu)
    private readonly khoHocBu: Repository<BuoiHocBu>,
  ) {}

  async layDanhSach(
    giangVienId: string,
    boLoc?: { lopHocId?: string; thuTrongTuan?: number },
  ) {
    const qb = this.khoLichDay
      .createQueryBuilder('ld')
      .innerJoinAndSelect('ld.lopHoc', 'lop')
      .leftJoinAndSelect('ld.coSoDayHoc', 'cs')
      .where('lop.lecturerId = :giangVienId', { giangVienId })
      .orderBy('ld.thuTrongTuan', 'ASC')
      .addOrderBy('ld.gioBatDau', 'ASC');

    if (boLoc?.lopHocId) {
      qb.andWhere('ld.lopHocId = :lopHocId', { lopHocId: boLoc.lopHocId });
    }
    if (boLoc?.thuTrongTuan) {
      qb.andWhere('ld.thuTrongTuan = :thu', { thu: boLoc.thuTrongTuan });
    }

    return qb.getMany();
  }

  async layLichHomNay(giangVienId: string) {
    const thuHomNay = layThuHienTaiVN();
    const ngayHomNay = layNgayHienTaiVN();

    const [lichCoDinh, lichHocBu] = await Promise.all([
      this.khoLichDay
        .createQueryBuilder('ld')
        .innerJoinAndSelect('ld.lopHoc', 'lop')
        .leftJoinAndSelect('ld.coSoDayHoc', 'cs')
        .where('lop.lecturerId = :giangVienId', { giangVienId })
        .andWhere('ld.thuTrongTuan = :thuHomNay', { thuHomNay })
        .andWhere('ld.dangHoatDong = :hoatDong', { hoatDong: true })
        .orderBy('ld.gioBatDau', 'ASC')
        .getMany(),
      this.khoHocBu
        .createQueryBuilder('hb')
        .innerJoinAndSelect('hb.lopHoc', 'lop')
        .leftJoinAndSelect('hb.coSoDayHoc', 'cs')
        .where('hb.giangVienId = :giangVienId', { giangVienId })
        .andWhere('hb.ngayHocBu = :ngayHomNay', { ngayHomNay })
        .andWhere('hb.trangThai IN (:...trangThai)', {
          trangThai: [TrangThaiHocBu.DA_LEN_LICH, TrangThaiHocBu.DANG_MO],
        })
        .orderBy('hb.gioBatDau', 'ASC')
        .getMany(),
    ]);

    return {
      ngayHomNay,
      thuTrongTuan: thuHomNay,
      lichCoDinh,
      lichHocBu,
    };
  }

  async taoMoi(giangVienId: string, dto: TaoLichDayDto) {
    const lopHoc = await this.khoLopHoc.findOne({
      where: { id: dto.lopHocId },
    });
    if (!lopHoc) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (lopHoc.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền tạo lịch cho lớp này.');
    }

    const gioBatDau = chuanHoaGio(dto.gioBatDau);
    const gioKetThuc = chuanHoaGio(dto.gioKetThuc);
    if (gioBatDau >= gioKetThuc) {
      throw new BadRequestException('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
    }

    // Kiểm tra trùng lịch của giảng viên trong cùng thứ
    const biTrung = await this.khoLichDay
      .createQueryBuilder('ld')
      .innerJoin('ld.lopHoc', 'lop')
      .where('lop.lecturerId = :giangVienId', { giangVienId })
      .andWhere('ld.thuTrongTuan = :thu', { thu: dto.thuTrongTuan })
      .andWhere('ld.dangHoatDong = true')
      .andWhere('ld.gioBatDau < :gioKetThuc AND ld.gioKetThuc > :gioBatDau', {
        gioBatDau,
        gioKetThuc,
      })
      .getOne();

    if (biTrung) {
      throw new ConflictException(
        'Khung giờ này bị trùng với một lịch dạy khác của bạn trong cùng thứ.',
      );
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

    const lichMoi = this.khoLichDay.create({
      lopHocId: dto.lopHocId,
      coSoId,
      thuTrongTuan: dto.thuTrongTuan,
      gioBatDau,
      gioKetThuc,
      maPhong: dto.maPhong?.trim() || lopHoc.roomCode,
      hieuLucTu: dto.hieuLucTu || null,
      hieuLucDen: dto.hieuLucDen || null,
      dangHoatDong: dto.dangHoatDong ?? true,
    });

    return this.khoLichDay.save(lichMoi);
  }

  async capNhat(giangVienId: string, id: string, dto: CapNhatLichDayDto) {
    const lich = await this.khoLichDay.findOne({
      where: { id },
      relations: { lopHoc: true },
    });
    if (!lich) {
      throw new NotFoundException('Không tìm thấy lịch dạy.');
    }
    if (lich.lopHoc?.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền sửa lịch dạy này.');
    }

    if (dto.thuTrongTuan !== undefined) lich.thuTrongTuan = dto.thuTrongTuan;
    if (dto.gioBatDau !== undefined) lich.gioBatDau = chuanHoaGio(dto.gioBatDau);
    if (dto.gioKetThuc !== undefined) {
      lich.gioKetThuc = chuanHoaGio(dto.gioKetThuc);
    }
    if (lich.gioBatDau >= lich.gioKetThuc) {
      throw new BadRequestException('Giờ kết thúc phải lớn hơn giờ bắt đầu.');
    }
    if (dto.maPhong !== undefined) lich.maPhong = dto.maPhong.trim() || null;
    if (dto.coSoId !== undefined) lich.coSoId = dto.coSoId || null;
    if (dto.dangHoatDong !== undefined) lich.dangHoatDong = dto.dangHoatDong;

    return this.khoLichDay.save(lich);
  }

  async xoa(giangVienId: string, id: string) {
    const lich = await this.khoLichDay.findOne({
      where: { id },
      relations: { lopHoc: true },
    });
    if (!lich) {
      throw new NotFoundException('Không tìm thấy lịch dạy.');
    }
    if (lich.lopHoc?.lecturerId !== giangVienId) {
      throw new ForbiddenException('Bạn không có quyền xóa lịch dạy này.');
    }

    await this.khoLichDay.remove(lich);
    return { daXoa: true, id };
  }
}
