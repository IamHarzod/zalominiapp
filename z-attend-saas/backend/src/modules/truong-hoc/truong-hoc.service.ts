import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KhoaBoMon, TruongHoc } from '../../entities';
import { TaoTruongHocDto } from './dto/tao-truong-hoc.dto';
import { TaoKhoaBoMonDto } from './dto/tao-khoa-bo-mon.dto';
import { DongImportTruongKhoaDto } from './dto/import-truong-khoa.dto';
import { DU_LIEU_TRUONG_KHOI_TAO } from './seeds/truong-hoc.seed';
import { DU_LIEU_BACH_KHOA } from './seeds/bachkhoa.seed';
import { DU_LIEU_NEU } from './seeds/neu.seed';

@Injectable()
export class TruongHocService implements OnModuleInit {
  private readonly logger = new Logger(TruongHocService.name);

  constructor(
    @InjectRepository(TruongHoc)
    private readonly khoTruongHoc: Repository<TruongHoc>,
    @InjectRepository(KhoaBoMon)
    private readonly khoKhoaBoMon: Repository<KhoaBoMon>,
  ) { }

  async onModuleInit() {
    try {
      await this.khoiTaoDuLieuMau();
    } catch (err: any) {
      this.logger.warn(`Bỏ qua seed danh mục trường học: ${err?.message}`);
    }
  }

  /**
   * Tự động seed idempotent cho các trường mẫu (bao gồm đầy đủ 68 ngành HUST).
   */
  async khoiTaoDuLieuMau() {
    const danhSachSeed = [
      ...DU_LIEU_TRUONG_KHOI_TAO.filter(
        (t) => t.maTruong !== 'HUST' && t.maTruong !== 'NEU',
      ),
      DU_LIEU_BACH_KHOA,
      DU_LIEU_NEU,
    ];

    let soKhoaMoi = 0;
    for (const item of danhSachSeed) {
      let truong = await this.khoTruongHoc.findOne({
        where: { maTruong: item.maTruong },
      });

      if (!truong) {
        truong = await this.khoTruongHoc.save(
          this.khoTruongHoc.create({
            maTruong: item.maTruong,
            tenTruong: item.tenTruong,
            diaChi: item.diaChi,
            dangHoatDong: true,
          }),
        );
      }

      for (const k of item.khoa) {
        const tonTai = await this.khoKhoaBoMon.findOne({
          where: { truongHocId: truong.id, maKhoa: k.maKhoa },
        });
        if (!tonTai) {
          await this.khoKhoaBoMon.save(
            this.khoKhoaBoMon.create({
              truongHocId: truong.id,
              maKhoa: k.maKhoa,
              tenKhoa: k.tenKhoa,
              dangHoatDong: true,
            }),
          );
          soKhoaMoi++;
        }
      }
    }

    if (soKhoaMoi > 0) {
      this.logger.log(`Đã đồng bộ thêm ${soKhoaMoi} khoa/ngành mới từ bộ seed.`);
    }
  }

  async layDanhSachTruong() {
    return this.khoTruongHoc.find({
      where: { dangHoatDong: true },
      relations: { danhSachKhoa: true },
      order: { tenTruong: 'ASC' },
    });
  }

  async layDanhSachKhoaTheoTruong(truongHocId: string) {
    const truong = await this.khoTruongHoc.findOne({ where: { id: truongHocId } });
    if (!truong) {
      throw new NotFoundException('Không tìm thấy trường học.');
    }
    return this.khoKhoaBoMon.find({
      where: { truongHocId, dangHoatDong: true },
      order: { tenKhoa: 'ASC' },
    });
  }

  async taoTruongHoc(dto: TaoTruongHocDto) {
    const maTruong = dto.maTruong.trim().toUpperCase();
    const tonTai = await this.khoTruongHoc.findOne({ where: { maTruong } });
    if (tonTai) {
      throw new ConflictException(`Mã trường "${maTruong}" đã tồn tại.`);
    }
    const moi = this.khoTruongHoc.create({
      maTruong,
      tenTruong: dto.tenTruong.trim(),
      diaChi: dto.diaChi?.trim() || null,
      dangHoatDong: true,
    });
    return this.khoTruongHoc.save(moi);
  }

  async taoKhoaBoMon(truongHocId: string, dto: TaoKhoaBoMonDto) {
    const truong = await this.khoTruongHoc.findOne({ where: { id: truongHocId } });
    if (!truong) {
      throw new NotFoundException('Không tìm thấy trường học.');
    }
    const maKhoa = dto.maKhoa.trim().toUpperCase();
    const tonTai = await this.khoKhoaBoMon.findOne({
      where: { truongHocId, maKhoa },
    });
    if (tonTai) {
      throw new ConflictException(`Mã khoa "${maKhoa}" đã tồn tại trong trường này.`);
    }
    const moi = this.khoKhoaBoMon.create({
      truongHocId,
      maKhoa,
      tenKhoa: dto.tenKhoa.trim(),
      dangHoatDong: true,
    });
    return this.khoKhoaBoMon.save(moi);
  }

  /**
   * Import hàng loạt Trường học & Khoa/Bộ môn từ Excel 1 sheet phẳng.
   * Nhiều dòng cùng Mã trường tự động gom thành nhiều Khoa thuộc trường đó.
   */
  async importTruongVaKhoa(danhSach: DongImportTruongKhoaDto[]) {
    let soTruongMoi = 0;
    let soKhoaMoi = 0;
    const cacheTruong = new Map<string, TruongHoc>();

    for (const dong of danhSach) {
      const maTruong = dong.maTruong.trim().toUpperCase();
      const tenTruong = dong.tenTruong.trim();
      if (!maTruong || !tenTruong) continue;

      let truong = cacheTruong.get(maTruong);
      if (!truong) {
        const existing = await this.khoTruongHoc.findOne({ where: { maTruong } });
        if (existing) {
          truong = existing;
        } else {
          truong = await this.khoTruongHoc.save(
            this.khoTruongHoc.create({
              maTruong,
              tenTruong,
              diaChi: dong.diaChi?.trim() || null,
              dangHoatDong: true,
            }),
          );
          soTruongMoi++;
        }
        cacheTruong.set(maTruong, truong);
      }

      const maKhoa = dong.maKhoa?.trim().toUpperCase();
      const tenKhoa = dong.tenKhoa?.trim();
      if (maKhoa && tenKhoa) {
        const khoaTonTai = await this.khoKhoaBoMon.findOne({
          where: { truongHocId: truong.id, maKhoa },
        });
        if (!khoaTonTai) {
          await this.khoKhoaBoMon.save(
            this.khoKhoaBoMon.create({
              truongHocId: truong.id,
              maKhoa,
              tenKhoa,
              dangHoatDong: true,
            }),
          );
          soKhoaMoi++;
        }
      }
    }

    return {
      soTruongMoi,
      soKhoaMoi,
      tongDongXuLy: danhSach.length,
    };
  }
}
