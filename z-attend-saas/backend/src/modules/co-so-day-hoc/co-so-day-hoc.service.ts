import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoSoDayHoc, User, UserRole } from '../../entities';
import { TaoCoSoDto } from './dto/tao-co-so.dto';
import { CapNhatCoSoDto } from './dto/cap-nhat-co-so.dto';

@Injectable()
export class CoSoDayHocService {
  constructor(
    @InjectRepository(CoSoDayHoc)
    private readonly khoCoSo: Repository<CoSoDayHoc>,
    @InjectRepository(User)
    private readonly khoNguoiDung: Repository<User>,
  ) {}

  /**
   * Dùng chung theo Trường: trả về toàn bộ cơ sở thuộc cùng truong_hoc_id
   * (kèm các cơ sở do chính GV tạo nếu chưa gán trường).
   */
  async layDanhSach(giangVienId: string, baoGomDaXoa = false) {
    const gv = await this.khoNguoiDung.findOne({ where: { id: giangVienId } });
    const qb = this.khoCoSo
      .createQueryBuilder('cs')
      .leftJoinAndSelect('cs.truongHoc', 'truong')
      .leftJoinAndSelect('cs.giangVien', 'gv');

    if (baoGomDaXoa) {
      qb.withDeleted();
    }

    if (gv?.truongHocId) {
      qb.where('cs.truong_hoc_id = :truongId OR cs.giang_vien_id = :gvId', {
        truongId: gv.truongHocId,
        gvId: giangVienId,
      });
    } else {
      qb.where('cs.giang_vien_id = :gvId', { gvId: giangVienId });
    }

    const danhSach = await qb.orderBy('cs.ngay_tao', 'DESC').getMany();
    return danhSach.map((cs) => ({
      ...cs,
      tenNguoiTao: cs.giangVien?.fullName || null,
      coQuyenSua:
        cs.giangVienId === giangVienId || gv?.role === UserRole.ADMIN,
    }));
  }

  async taoMoi(giangVienId: string, dto: TaoCoSoDto) {
    const gv = await this.khoNguoiDung.findOne({ where: { id: giangVienId } });
    const coSoMoi = this.khoCoSo.create({
      giangVienId,
      truongHocId: gv?.truongHocId || null,
      tenCoSo: dto.tenCoSo.trim(),
      diaChi: dto.diaChi?.trim() || null,
      viDo: Number(dto.viDo),
      kinhDo: Number(dto.kinhDo),
      banKinhMacDinh: dto.banKinhMacDinh ?? 50,
    });
    return this.khoCoSo.save(coSoMoi);
  }

  async capNhat(giangVienId: string, id: string, dto: CapNhatCoSoDto) {
    const [coSo, gv] = await Promise.all([
      this.khoCoSo.findOne({ where: { id } }),
      this.khoNguoiDung.findOne({ where: { id: giangVienId } }),
    ]);
    if (!coSo) {
      throw new NotFoundException('Không tìm thấy cơ sở dạy học.');
    }
    if (coSo.giangVienId !== giangVienId && gv?.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Chỉ người tạo cơ sở hoặc Quản trị viên mới có quyền chỉnh sửa.',
      );
    }

    if (dto.tenCoSo !== undefined) coSo.tenCoSo = dto.tenCoSo.trim();
    if (dto.diaChi !== undefined) coSo.diaChi = dto.diaChi.trim() || null;
    if (dto.viDo !== undefined) coSo.viDo = Number(dto.viDo);
    if (dto.kinhDo !== undefined) coSo.kinhDo = Number(dto.kinhDo);
    if (dto.banKinhMacDinh !== undefined) {
      coSo.banKinhMacDinh = dto.banKinhMacDinh;
    }

    return this.khoCoSo.save(coSo);
  }

  async xoaMem(giangVienId: string, id: string) {
    const [coSo, gv] = await Promise.all([
      this.khoCoSo.findOne({ where: { id } }),
      this.khoNguoiDung.findOne({ where: { id: giangVienId } }),
    ]);
    if (!coSo) {
      throw new NotFoundException('Không tìm thấy cơ sở dạy học.');
    }
    if (coSo.giangVienId !== giangVienId && gv?.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Chỉ người tạo cơ sở hoặc Quản trị viên mới có quyền xóa.',
      );
    }

    await this.khoCoSo.softDelete(id);
    return { daXoa: true, id, message: 'Đã lưu trữ (xóa mềm) cơ sở dạy học.' };
  }

  async khoiPhuc(giangVienId: string, id: string) {
    const [coSo, gv] = await Promise.all([
      this.khoCoSo.findOne({ where: { id }, withDeleted: true }),
      this.khoNguoiDung.findOne({ where: { id: giangVienId } }),
    ]);
    if (!coSo) {
      throw new NotFoundException('Không tìm thấy cơ sở dạy học.');
    }
    if (coSo.giangVienId !== giangVienId && gv?.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Bạn không có quyền khôi phục cơ sở này.');
    }

    await this.khoCoSo.restore(id);
    return this.khoCoSo.findOne({ where: { id } });
  }
}
