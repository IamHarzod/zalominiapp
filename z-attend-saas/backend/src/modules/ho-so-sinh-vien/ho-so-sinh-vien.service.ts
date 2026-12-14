import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ClassEnrollment,
  Classroom,
  HoSoSinhVien,
  KhoaBoMon,
  TruongHoc,
  User,
} from '../../entities';
import { TaoHoSoSinhVienDto } from './dto/tao-ho-so-sinh-vien.dto';

@Injectable()
export class HoSoSinhVienService {
  constructor(
    @InjectRepository(HoSoSinhVien)
    private readonly khoHoSo: Repository<HoSoSinhVien>,
    @InjectRepository(User)
    private readonly khoNguoiDung: Repository<User>,
    @InjectRepository(TruongHoc)
    private readonly khoTruongHoc: Repository<TruongHoc>,
    @InjectRepository(KhoaBoMon)
    private readonly khoKhoaBoMon: Repository<KhoaBoMon>,
    @InjectRepository(Classroom)
    private readonly khoLopHoc: Repository<Classroom>,
    @InjectRepository(ClassEnrollment)
    private readonly khoGhiDanh: Repository<ClassEnrollment>,
  ) {}

  async layDanhSachCuaToi(nguoiDungId: string) {
    return this.khoHoSo.find({
      where: { nguoiDungId },
      relations: { truongHoc: true, khoaBoMon: true },
      order: { laMacDinh: 'DESC', ngayTao: 'ASC' },
    });
  }

  /**
   * Thêm hồ sơ học tập mới (Song bằng / Văn bằng 2) cho cùng 1 tài khoản Zalo.
   * Ràng buộc chặt UNIQUE(truong_hoc_id, ma_sinh_vien) để không bao giờ trùng MSSV trong cùng trường.
   */
  async taoHoSoMoi(nguoiDungId: string, dto: TaoHoSoSinhVienDto) {
    const user = await this.khoNguoiDung.findOne({ where: { id: nguoiDungId } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
    }

    const truong = await this.khoTruongHoc.findOne({
      where: { id: dto.truongHocId, dangHoatDong: true },
    });
    if (!truong) {
      throw new NotFoundException('Trường học đã chọn không tồn tại.');
    }

    let khoa: KhoaBoMon | null = null;
    if (dto.khoaBoMonId) {
      khoa = await this.khoKhoaBoMon.findOne({
        where: { id: dto.khoaBoMonId, truongHocId: truong.id },
      });
      if (!khoa) {
        throw new BadRequestException('Khoa/Bộ môn không thuộc Trường học đã chọn.');
      }
    }

    const maSvChuan = dto.maSinhVien.trim().toUpperCase();

    // Kiểm tra trùng MSSV trong cùng Trường học
    const trungMa = await this.khoHoSo.findOne({
      where: { truongHocId: truong.id, maSinhVien: maSvChuan },
    });
    if (trungMa) {
      throw new ConflictException(
        `Mã số sinh viên "${maSvChuan}" đã được đăng ký tại ${truong.tenTruong}.`,
      );
    }

    const soHoSoHienTai = await this.khoHoSo.count({ where: { nguoiDungId } });
    const laMacDinh = soHoSoHienTai === 0;

    const hoSo = this.khoHoSo.create({
      nguoiDungId,
      truongHocId: truong.id,
      khoaBoMonId: khoa?.id || null,
      maSinhVien: maSvChuan,
      lopHanhChinh: dto.lopHanhChinh?.trim().toUpperCase() || null,
      khoaHoc: dto.khoaHoc?.trim().toUpperCase() || null,
      laMacDinh,
    });
    const daLuu = await this.khoHoSo.save(hoSo);

    // Tự động liên kết các bản ghi ghi danh Excel có sẵn thuộc các lớp cùng trường
    await this.lienKetGhiDanhTheoTruong(user, truong.id, maSvChuan);

    if (laMacDinh) {
      await this.dongBoHoSoLenUser(user, daLuu, truong);
    }

    return this.khoHoSo.findOne({
      where: { id: daLuu.id },
      relations: { truongHoc: true, khoaBoMon: true },
    });
  }

  /**
   * Chuyển hồ sơ học tập đang kích hoạt (cho SV học Song bằng / Văn bằng 2)
   * và đồng bộ trực tiếp lên bảng users để các màn hình Điểm danh / Lớp học lọc đúng Trường & Khoa.
   */
  async kichHoatHoSo(nguoiDungId: string, hoSoId: string) {
    const hoSo = await this.khoHoSo.findOne({
      where: { id: hoSoId },
      relations: { truongHoc: true, khoaBoMon: true },
    });
    if (!hoSo) {
      throw new NotFoundException('Không tìm thấy hồ sơ sinh viên.');
    }
    if (hoSo.nguoiDungId !== nguoiDungId) {
      throw new ForbiddenException('Bạn không có quyền kích hoạt hồ sơ này.');
    }

    const user = await this.khoNguoiDung.findOne({ where: { id: nguoiDungId } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản.');
    }

    // Đặt tất cả hồ sơ khác về false, hồ sơ chọn thành true
    await this.khoHoSo
      .createQueryBuilder()
      .update(HoSoSinhVien)
      .set({ laMacDinh: false })
      .where('nguoi_dung_id = :nguoiDungId', { nguoiDungId })
      .execute();

    hoSo.laMacDinh = true;
    await this.khoHoSo.save(hoSo);

    const updatedUser = await this.dongBoHoSoLenUser(user, hoSo, hoSo.truongHoc);

    return {
      hoSo,
      user: {
        id: updatedUser.id,
        zaloUserId: updatedUser.zaloUserId,
        studentCode: updatedUser.studentCode,
        fullName: updatedUser.fullName,
        truongHocId: updatedUser.truongHocId,
        khoaBoMonId: updatedUser.khoaBoMonId,
        schoolName: updatedUser.schoolName,
        administrativeClass: updatedUser.administrativeClass,
        cohort: updatedUser.cohort,
        phoneNumber: updatedUser.phoneNumber,
        avatarUrl: updatedUser.avatarUrl,
        role: updatedUser.role,
        status: updatedUser.status,
      },
    };
  }

  private async dongBoHoSoLenUser(
    user: User,
    hoSo: HoSoSinhVien,
    truong: TruongHoc,
  ) {
    user.truongHocId = hoSo.truongHocId;
    user.khoaBoMonId = hoSo.khoaBoMonId;
    user.studentCode = hoSo.maSinhVien;
    user.schoolName = truong?.tenTruong || user.schoolName;
    user.administrativeClass = hoSo.lopHanhChinh;
    user.cohort = hoSo.khoaHoc;
    return this.khoNguoiDung.save(user);
  }

  private async lienKetGhiDanhTheoTruong(
    user: User,
    truongHocId: string,
    maSinhVien: string,
  ) {
    const lopCungTruong = await this.khoLopHoc.find({
      where: { truongHocId },
      select: { id: true },
    });
    if (lopCungTruong.length === 0) return;

    const danhSachLopId = lopCungTruong.map((l) => l.id);
    await this.khoGhiDanh
      .createQueryBuilder()
      .update(ClassEnrollment)
      .set({
        studentId: user.id,
        fullName: user.fullName,
        phoneNumber: user.phoneNumber,
      })
      .where('student_code = :maSv AND student_id IS NULL AND class_id IN (:...ids)', {
        maSv: maSinhVien,
        ids: danhSachLopId,
      })
      .execute();
  }
}
