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

const DU_LIEU_TRUONG_MAU: Array<{
  maTruong: string;
  tenTruong: string;
  diaChi: string;
  khoa: Array<{ maKhoa: string; tenKhoa: string }>;
}> = [
    {
      maTruong: 'UIT',
      tenTruong: 'Trường Đại học Công nghệ Thông tin (UIT)',
      diaChi: 'Khu phố 6, P. Linh Trung, TP. Thủ Đức, TP.HCM',
      khoa: [
        { maKhoa: 'CNPM', tenKhoa: 'Khoa Công nghệ Phần mềm' },
        { maKhoa: 'KHMT', tenKhoa: 'Khoa Khoa học Máy tính' },
        { maKhoa: 'HTTT', tenKhoa: 'Khoa Hệ thống Thông tin' },
        { maKhoa: 'MMT', tenKhoa: 'Khoa Mạng máy tính và Truyền thông' },
        { maKhoa: 'KTMT', tenKhoa: 'Khoa Kỹ thuật Máy tính' },
        { maKhoa: 'KTTT', tenKhoa: 'Khoa Khoa học và Kỹ thuật Thông tin' },
      ],
    },
    {
      maTruong: 'HCMUT',
      tenTruong: 'Trường Đại học Bách Khoa (HCMUT)',
      diaChi: '268 Lý Thường Kiệt, Quận 10, TP.HCM',
      khoa: [
        { maKhoa: 'KHMT', tenKhoa: 'Khoa Khoa học và Kỹ thuật Máy tính' },
        { maKhoa: 'DIEN', tenKhoa: 'Khoa Điện - Điện tử' },
        { maKhoa: 'COKHI', tenKhoa: 'Khoa Cơ khí' },
        { maKhoa: 'QLCN', tenKhoa: 'Khoa Quản lý Công nghiệp' },
      ],
    },
    {
      maTruong: 'HUTECH',
      tenTruong: 'Trường Đại học Công nghệ TP.HCM (HUTECH)',
      diaChi: '475A Điện Biên Phủ, Quận Bình Thạnh, TP.HCM',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'QTKD', tenKhoa: 'Khoa Quản trị Kinh doanh' },
        { maKhoa: 'TTTK', tenKhoa: 'Khoa Truyền thông và Thiết kế' },
      ],
    },
    {
      maTruong: 'PTIT',
      tenTruong: 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)',
      diaChi: '11 Nguyễn Đình Chiểu, Quận 1, TP.HCM',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'ATTT', tenKhoa: 'Khoa An toàn Thông tin' },
        { maKhoa: 'DPT', tenKhoa: 'Khoa Đa phương tiện' },
      ],
    },
    {
      maTruong: 'UEH',
      tenTruong: 'Đại học Kinh tế TP.HCM (UEH)',
      diaChi: '59C Nguyễn Đình Chiểu, Quận 3, TP.HCM',
      khoa: [
        { maKhoa: 'BIT', tenKhoa: 'Khoa Công nghệ Thông tin Kinh doanh' },
        { maKhoa: 'TCNH', tenKhoa: 'Khoa Tài chính - Ngân hàng' },
        { maKhoa: 'KETOAN', tenKhoa: 'Khoa Kế toán' },
      ],
    },
    // --- Các trường Đại học / Học viện tại Hà Nội ---
    {
      maTruong: 'HUST',
      tenTruong: 'Đại học Bách khoa Hà Nội (HUST)',
      diaChi: 'Số 1 Đại Cồ Việt, Quận Hai Bà Trưng, Hà Nội',
      khoa: [
        { maKhoa: 'SOICT', tenKhoa: 'Trường Công nghệ Thông tin và Truyền thông' },
        { maKhoa: 'SEEE', tenKhoa: 'Trường Điện - Điện tử' },
        { maKhoa: 'SME', tenKhoa: 'Trường Cơ khí' },
        { maKhoa: 'SEM', tenKhoa: 'Trường Kinh tế' },
      ],
    },
    {
      maTruong: 'UET',
      tenTruong: 'Trường Đại học Công nghệ - ĐHQGHN (UET)',
      diaChi: '144 Xuân Thủy, Quận Cầu Giấy, Hà Nội',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'DTVT', tenKhoa: 'Khoa Điện tử Viễn thông' },
        { maKhoa: 'CHKT', tenKhoa: 'Khoa Cơ học Kỹ thuật và Tự động hóa' },
        { maKhoa: 'AI', tenKhoa: 'Viện Trí tuệ Nhân tạo' },
      ],
    },
    {
      maTruong: 'NEU',
      tenTruong: 'Đại học Kinh tế Quốc dân (NEU)',
      diaChi: '207 Giải Phóng, Quận Hai Bà Trưng, Hà Nội',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'HTTTQL', tenKhoa: 'Khoa Hệ thống Thông tin Quản lý' },
        { maKhoa: 'QTKD', tenKhoa: 'Khoa Quản trị Kinh doanh' },
        { maKhoa: 'NHTC', tenKhoa: 'Viện Ngân hàng - Tài chính' },
      ],
    },
    {
      maTruong: 'FTU',
      tenTruong: 'Trường Đại học Ngoại thương (FTU)',
      diaChi: '91 Chùa Láng, Quận Đống Đa, Hà Nội',
      khoa: [
        { maKhoa: 'KTQT', tenKhoa: 'Khoa Kinh tế Quốc tế' },
        { maKhoa: 'QTKD', tenKhoa: 'Khoa Quản trị Kinh doanh' },
        { maKhoa: 'TCNH', tenKhoa: 'Khoa Tài chính - Ngân hàng' },
        { maKhoa: 'TATM', tenKhoa: 'Khoa Tiếng Anh Thương mại' },
      ],
    },
    {
      maTruong: 'HAUI',
      tenTruong: 'Trường Đại học Công nghiệp Hà Nội (HaUI)',
      diaChi: '298 Cầu Diễn, Quận Bắc Từ Liêm, Hà Nội',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Trường Công nghệ Thông tin và Truyền thông' },
        { maKhoa: 'DIENTU', tenKhoa: 'Khoa Điện tử' },
        { maKhoa: 'COKHI', tenKhoa: 'Trường Cơ khí - Ô tô' },
        { maKhoa: 'KTKT', tenKhoa: 'Khoa Kế toán - Kiểm toán' },
      ],
    },
    {
      maTruong: 'TLU',
      tenTruong: 'Trường Đại học Thủy lợi (TLU)',
      diaChi: '175 Tây Sơn, Quận Đống Đa, Hà Nội',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'CONGTRINH', tenKhoa: 'Khoa Công trình' },
        { maKhoa: 'KTQL', tenKhoa: 'Khoa Kinh tế và Quản lý' },
      ],
    },
    {
      maTruong: 'UTC',
      tenTruong: 'Trường Đại học Giao thông Vận tải (UTC)',
      diaChi: 'Số 3 Cầu Giấy, Quận Đống Đa, Hà Nội',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'CONGTRINH', tenKhoa: 'Khoa Công trình' },
        { maKhoa: 'DIEN', tenKhoa: 'Khoa Điện - Điện tử' },
        { maKhoa: 'VTKT', tenKhoa: 'Khoa Vận tải - Kinh tế' },
      ],
    },
    {
      maTruong: 'FPT_HN',
      tenTruong: 'Trường Đại học FPT Hà Nội',
      diaChi: 'Khu Công nghệ cao Hòa Lạc, Huyện Thạch Thất, Hà Nội',
      khoa: [
        { maKhoa: 'SE', tenKhoa: 'Kỹ thuật Phần mềm' },
        { maKhoa: 'AI', tenKhoa: 'Trí tuệ Nhân tạo' },
        { maKhoa: 'IA', tenKhoa: 'An toàn Thông tin' },
        { maKhoa: 'GD', tenKhoa: 'Thiết kế Mỹ thuật số' },
        { maKhoa: 'BA', tenKhoa: 'Quản trị Kinh doanh' },
      ],
    },
    {
      maTruong: 'ACTVN',
      tenTruong: 'Học viện Kỹ thuật Mật mã (KMA)',
      diaChi: '141 Chiến Thắng, Huyện Thanh Trì, Hà Nội',
      khoa: [
        { maKhoa: 'ATTT', tenKhoa: 'Khoa An toàn Thông tin' },
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'DTVT', tenKhoa: 'Khoa Điện tử Viễn thông' },
      ],
    },
    {
      maTruong: 'TMU',
      tenTruong: 'Trường Đại học Thương mại (TMU)',
      diaChi: '79 Hồ Tùng Mậu, Quận Cầu Giấy, Hà Nội',
      khoa: [
        { maKhoa: 'HTTTKT', tenKhoa: 'Khoa Hệ thống Thông tin Kinh tế và Thương mại điện tử' },
        { maKhoa: 'MKT', tenKhoa: 'Khoa Marketing' },
        { maKhoa: 'QTKD', tenKhoa: 'Khoa Quản trị Kinh doanh' },
        { maKhoa: 'KTKT', tenKhoa: 'Khoa Kế toán - Kiểm toán' },
      ],
    },
    {
      maTruong: 'HUBT',
      tenTruong: 'Trường Đại học Kinh doanh và Công nghệ Hà Nội (HUBT)',
      diaChi: '29A ngõ 124 Vĩnh Tuy, Quận Hai Bà Trưng, Hà Nội',
      khoa: [
        { maKhoa: 'CNTT', tenKhoa: 'Khoa Công nghệ Thông tin' },
        { maKhoa: 'QLKD', tenKhoa: 'Khoa Quản lý Kinh doanh' },
        { maKhoa: 'TCNH', tenKhoa: 'Khoa Tài chính - Ngân hàng' },
        { maKhoa: 'KETOAN', tenKhoa: 'Khoa Kế toán' },
      ],
    },
  ];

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

  async khoiTaoDuLieuMau() {
    let soTruongMoi = 0;

    for (const item of DU_LIEU_TRUONG_MAU) {
      let truong = await this.khoTruongHoc.findOne({
        where: { maTruong: item.maTruong },
      });

            if(!truong) {
              truong = await this.khoTruongHoc.save(
                this.khoTruongHoc.create({
                  maTruong: item.maTruong,
                  tenTruong: item.tenTruong,
                  diaChi: item.diaChi,
                  dangHoatDong: true,
                }),
              );
              soTruongMoi++;
            }

      for(const k of item.khoa) {
          const khoaTonTai = await this.khoKhoaBoMon.findOne({
            where: { truongHocId: truong.id, maKhoa: k.maKhoa },
          });
          if(!khoaTonTai) {
            await this.khoKhoaBoMon.save(
              this.khoKhoaBoMon.create({
                truongHocId: truong.id,
                maKhoa: k.maKhoa,
                tenKhoa: k.tenKhoa,
                dangHoatDong: true,
              }),
            );
          }
        }
    }

      if (soTruongMoi > 0) {
        this.logger.log(
          `Đã bổ sung ${soTruongMoi} trường học mẫu cùng danh sách khoa/bộ môn.`,
        );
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
  }
