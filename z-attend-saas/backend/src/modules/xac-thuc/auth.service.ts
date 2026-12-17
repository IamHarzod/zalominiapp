import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  ClassEnrollment,
  Classroom,
  HoSoSinhVien,
  KhoaBoMon,
  TruongHoc,
  User,
  UserRole,
  UserStatus,
} from '../../entities';
import { ZaloService } from '../zalo/zalo.service';
import { ZaloLoginDto } from './dto/zalo-login.dto';
import { BindStudentProfileDto } from './dto/bind-student-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { DangNhapGiangVienDto } from './dto/dang-nhap-giang-vien.dto';
import { DangKyGiangVienDto } from './dto/dang-ky-giang-vien.dto';
import { TaoGiangVienAdminDto } from './dto/tao-giang-vien-admin.dto';
import { DoiMatKhauDto, LienKetZaloDto } from './dto/quan-ly-giang-vien.dto';
import { bamMatKhau, kiemTraMatKhau } from './utils/mat-khau.util';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ClassEnrollment)
    private readonly enrollmentRepository: Repository<ClassEnrollment>,
    @InjectRepository(Classroom)
    private readonly classroomRepository: Repository<Classroom>,
    @InjectRepository(TruongHoc)
    private readonly khoTruongHoc: Repository<TruongHoc>,
    @InjectRepository(KhoaBoMon)
    private readonly khoKhoaBoMon: Repository<KhoaBoMon>,
    @InjectRepository(HoSoSinhVien)
    private readonly khoHoSoSinhVien: Repository<HoSoSinhVien>,
    private readonly jwtService: JwtService,
    private readonly zaloService: ZaloService,
  ) {}

  /**
   * Sinh JWT Token chính thức cho người dùng
   */
  private generateAuthTokens(user: User) {
    const payload = {
      sub: user.id,
      role: user.role,
      zaloUserId: user.zaloUserId,
      studentCode: user.studentCode,
      type: 'OFFICIAL',
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '7d' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '30d' });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        zaloUserId: user.zaloUserId,
        studentCode: user.studentCode,
        fullName: user.fullName,
        email: user.email,
        lecturerCode: user.lecturerCode,
        truongHocId: user.truongHocId,
        khoaBoMonId: user.khoaBoMonId,
        schoolName: user.schoolName,
        administrativeClass: user.administrativeClass,
        cohort: user.cohort,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl,
        role: user.role,
        status: user.status,
      },
    };
  }

  /**
   * 1. API: Xác thực đăng nhập qua Zalo Access Token
   */
  async loginWithZalo(dto: ZaloLoginDto) {
    // 1. Xác thực với Zalo Graph API Server-to-Server
    const zaloProfile = await this.zaloService.getZaloProfile(dto.zaloAccessToken);
    this.logger.log(`Xác thực Zalo thành công cho user: ${zaloProfile.zaloUserId} (${zaloProfile.name})`);

    // 2. Tra cứu cơ sở dữ liệu xem Zalo ID này đã đăng ký chưa
    const existingUser = await this.userRepository.findOne({
      where: { zaloUserId: zaloProfile.zaloUserId },
    });

    // Case 1: Đã có tài khoản trên hệ thống
    if (existingUser) {
      if (existingUser.status === UserStatus.SUSPENDED) {
        throw new UnauthorizedException('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Giảng viên.');
      }

      // Cập nhật lại avatar nếu Zalo có thay đổi
      if (zaloProfile.avatarUrl && existingUser.avatarUrl !== zaloProfile.avatarUrl) {
        existingUser.avatarUrl = zaloProfile.avatarUrl;
        await this.userRepository.save(existingUser);
      }

      const tokens = this.generateAuthTokens(existingUser);
      return {
        isRegistered: true,
        ...tokens,
      };
    }

    // Case 2: Chưa có tài khoản -> Sinh tempToken (hạn 300s) để sang bước Onboarding
    const tempPayload = {
      zaloUserId: zaloProfile.zaloUserId,
      type: 'TEMP_BINDING',
    };

    const tempToken = this.jwtService.sign(tempPayload, { expiresIn: '300s' });

    return {
      isRegistered: false,
      tempToken,
      zaloProfile: {
        zaloUserId: zaloProfile.zaloUserId,
        name: zaloProfile.name,
        avatarUrl: zaloProfile.avatarUrl,
      },
      message: 'Tài khoản chưa liên kết định danh. Vui lòng hoàn tất nhập MSSV và Số điện thoại.',
    };
  }

  /**
   * 2. API: Khóa cứng định danh Sinh viên (Tam giác: Zalo ID + MSSV + SĐT)
   */
  async bindStudentProfile(tempUser: { zaloUserId: string; isTemp?: boolean }, dto: BindStudentProfileDto) {
    if (!tempUser?.zaloUserId) {
      throw new UnauthorizedException('Phiên đăng ký định danh không hợp lệ hoặc đã hết hạn.');
    }

    const cleanStudentCode = dto.studentCode.trim().toUpperCase();
    const cleanFullName = dto.fullName.trim();

    // 1. Giải mã số điện thoại từ Zalo Phone Token (kèm Access Token thật của người dùng)
    const phoneNumber = await this.zaloService.getPhoneNumber(
      dto.phoneToken,
      dto.zaloAccessToken || '',
    );

    // 2. Bẫy lỗi gian lận: Kiểm tra tam giác định danh độc nhất
    // 2.1. Zalo ID đã bị bind chưa?
    const existingZalo = await this.userRepository.findOne({
      where: { zaloUserId: tempUser.zaloUserId },
    });
    if (existingZalo) {
      throw new ConflictException({
        statusCode: 409,
        error: 'IDENTITY_ALREADY_BOUND',
        message: 'Tài khoản Zalo này đã được liên kết với một hồ sơ sinh viên khác.',
      });
    }

    // 2.0. Xác định Trường học & Khoa/Bộ môn chuẩn theo bảng truong_hoc / khoa_bo_mon
    let truongHoc: TruongHoc | null = null;
    if (dto.truongHocId) {
      truongHoc = await this.khoTruongHoc.findOne({
        where: { id: dto.truongHocId, dangHoatDong: true },
      });
      if (!truongHoc) {
        throw new BadRequestException('Trường học đã chọn không tồn tại trong hệ thống.');
      }
    } else if (dto.schoolName?.trim()) {
      truongHoc = await this.khoTruongHoc.findOne({
        where: { tenTruong: dto.schoolName.trim() },
      });
    }

    let khoaBoMon: KhoaBoMon | null = null;
    if (dto.khoaBoMonId && truongHoc) {
      khoaBoMon = await this.khoKhoaBoMon.findOne({
        where: { id: dto.khoaBoMonId, truongHocId: truongHoc.id },
      });
      if (!khoaBoMon) {
        throw new BadRequestException('Khoa/Bộ môn không thuộc Trường học đã chọn.');
      }
    }

    const resolvedSchoolName =
      truongHoc?.tenTruong || dto.schoolName?.trim() || 'Chưa xác định';

    // 2.2. Kiểm tra trùng MSSV trong cùng Trường học (ho_so_sinh_vien)
    if (truongHoc) {
      const trungHoSo = await this.khoHoSoSinhVien.findOne({
        where: { truongHocId: truongHoc.id, maSinhVien: cleanStudentCode },
      });
      if (trungHoSo) {
        throw new ConflictException({
          statusCode: 409,
          error: 'IDENTITY_ALREADY_BOUND',
          message: `Mã số sinh viên "${cleanStudentCode}" đã được đăng ký tại ${truongHoc.tenTruong}.`,
        });
      }
    }

    // Kiểm tra hồ sơ PENDING do Giảng viên import trước hoặc vừa được mở khóa thiết bị
    const existingStudentCode = await this.userRepository.findOne({
      where: truongHoc
        ? { studentCode: cleanStudentCode, truongHocId: truongHoc.id }
        : { studentCode: cleanStudentCode },
    });
    const isClaimablePreImported =
      existingStudentCode &&
      (existingStudentCode.status === UserStatus.PENDING ||
        !existingStudentCode.zaloUserId ||
        existingStudentCode.zaloUserId.startsWith('pending_') ||
        existingStudentCode.zaloUserId.startsWith('unlocked_'));

    if (existingStudentCode && !isClaimablePreImported) {
      throw new ConflictException({
        statusCode: 409,
        error: 'IDENTITY_ALREADY_BOUND',
        message: `Mã số sinh viên "${cleanStudentCode}" đã được đăng ký bởi một tài khoản Zalo khác. Vui lòng liên hệ Giảng viên nếu đây là sự nhầm lẫn.`,
      });
    }

    // 2.3. Số điện thoại đã bị chiếm chưa?
    const existingPhone = await this.userRepository.findOne({
      where: { phoneNumber },
    });
    if (
      existingPhone &&
      (!isClaimablePreImported || existingPhone.id !== existingStudentCode.id)
    ) {
      throw new ConflictException({
        statusCode: 409,
        error: 'IDENTITY_ALREADY_BOUND',
        message: `Số điện thoại "${phoneNumber}" đã được liên kết trên hệ thống. Mỗi sinh viên chỉ được dùng 1 số điện thoại duy nhất.`,
      });
    }

    // 3. Khởi tạo hoặc cập nhật hồ sơ Sinh viên (Khóa cứng vĩnh viễn + Lưu Trường, Khoa, Lớp & Khóa)
    let savedUser: User;
    if (isClaimablePreImported && existingStudentCode) {
      existingStudentCode.zaloUserId = tempUser.zaloUserId;
      existingStudentCode.phoneNumber = phoneNumber;
      existingStudentCode.fullName = cleanFullName;
      existingStudentCode.truongHocId = truongHoc?.id || null;
      existingStudentCode.khoaBoMonId = khoaBoMon?.id || null;
      existingStudentCode.schoolName = resolvedSchoolName;
      existingStudentCode.administrativeClass = dto.administrativeClass.trim().toUpperCase();
      existingStudentCode.cohort = dto.cohort.trim().toUpperCase();
      existingStudentCode.role = UserRole.STUDENT;
      existingStudentCode.status = UserStatus.ACTIVE;
      savedUser = await this.userRepository.save(existingStudentCode);
    } else {
      const newUser = this.userRepository.create({
        zaloUserId: tempUser.zaloUserId,
        studentCode: cleanStudentCode,
        phoneNumber,
        fullName: cleanFullName,
        truongHocId: truongHoc?.id || null,
        khoaBoMonId: khoaBoMon?.id || null,
        schoolName: resolvedSchoolName,
        administrativeClass: dto.administrativeClass.trim().toUpperCase(),
        cohort: dto.cohort.trim().toUpperCase(),
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
      });
      savedUser = await this.userRepository.save(newUser);
    }

    // Lưu bản ghi hồ sơ đầu tiên vào ho_so_sinh_vien (hỗ trợ Song bằng / Văn bằng 2 về sau)
    if (truongHoc) {
      const daCoHoSo = await this.khoHoSoSinhVien.findOne({
        where: { truongHocId: truongHoc.id, maSinhVien: cleanStudentCode },
      });
      if (!daCoHoSo) {
        await this.khoHoSoSinhVien.save(
          this.khoHoSoSinhVien.create({
            nguoiDungId: savedUser.id,
            truongHocId: truongHoc.id,
            khoaBoMonId: khoaBoMon?.id || null,
            maSinhVien: cleanStudentCode,
            lopHanhChinh: savedUser.administrativeClass,
            khoaHoc: savedUser.cohort,
            laMacDinh: true,
          }),
        );
      }
    }

    this.logger.log(
      `Đã khóa cứng thành công Sinh viên: ${savedUser.fullName} | MSSV: ${savedUser.studentCode} | ZaloID: ${savedUser.zaloUserId} | SĐT: ${savedUser.phoneNumber}`,
    );

    // Tự động liên kết các bản ghi ghi danh đã được Giảng viên cùng Trường import Excel trước đó (student_id = NULL)
    if (truongHoc) {
      const lopCungTruong = await this.classroomRepository
        .createQueryBuilder('c')
        .select('c.id', 'id')
        .where('c.truong_hoc_id = :truongId OR c.truong_hoc_id IS NULL', {
          truongId: truongHoc.id,
        })
        .getRawMany();
      const danhSachLopId = lopCungTruong.map((row) => row.id);
      if (danhSachLopId.length > 0) {
        await this.enrollmentRepository
          .createQueryBuilder()
          .update(ClassEnrollment)
          .set({
            studentId: savedUser.id,
            fullName: savedUser.fullName,
            phoneNumber: savedUser.phoneNumber,
          })
          .where('student_code = :maSv AND student_id IS NULL AND class_id IN (:...ids)', {
            maSv: cleanStudentCode,
            ids: danhSachLopId,
          })
          .execute();
      }
    } else {
      await this.enrollmentRepository
        .createQueryBuilder()
        .update(ClassEnrollment)
        .set({
          studentId: savedUser.id,
          fullName: savedUser.fullName,
          phoneNumber: savedUser.phoneNumber,
        })
        .where('student_code = :maSv AND student_id IS NULL', {
          maSv: cleanStudentCode,
        })
        .execute();
    }

    // 4. Sinh bộ token chính thức để sinh viên bắt đầu điểm danh
    const tokens = this.generateAuthTokens(savedUser);
    return {
      message: 'Liên kết định danh thành công. Tài khoản sinh viên đã được kích hoạt.',
      ...tokens,
    };
  }

  /**
   * 3. API: Lấy thông tin tài khoản hiện tại
   */
  async getProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { truongHoc: true, khoaBoMon: true },
    });
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản.');
    }

    const soLopDangQuanLy =
      user.role !== UserRole.STUDENT
        ? await this.classroomRepository.count({ where: { lecturerId: user.id } })
        : 0;

    return {
      id: user.id,
      zaloUserId: user.zaloUserId,
      studentCode: user.studentCode,
      fullName: user.fullName,
      email: user.email,
      lecturerCode: user.lecturerCode,
      verificationNote: user.verificationNote,
      truongHocId: user.truongHocId,
      khoaBoMonId: user.khoaBoMonId,
      tenTruong: user.truongHoc?.tenTruong || user.schoolName,
      tenKhoa: user.khoaBoMon?.tenKhoa || null,
      schoolName: user.truongHoc?.tenTruong || user.schoolName,
      administrativeClass: user.administrativeClass,
      cohort: user.cohort,
      phoneNumber: user.phoneNumber,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
      daCoLopHoc: soLopDangQuanLy > 0,
      createdAt: user.createdAt,
    };
  }

  /**
   * 3.5. API: Cập nhật thông tin cá nhân
   * - Sinh viên: khóa đổi Trường/MSSV trực tiếp (dùng module ho-so-sinh-vien cho Song bằng / VB2)
   * - Giảng viên: chọn Trường & Khoa chuẩn; khóa đổi Trường khi đã tạo lớp học
   */
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản.');
    }

    if (dto.fullName !== undefined && dto.fullName.trim()) {
      user.fullName = dto.fullName.trim();
    }
    if (dto.avatarUrl !== undefined) {
      user.avatarUrl = dto.avatarUrl.trim() || null;
    }

    if (user.role === UserRole.STUDENT) {
      // Sinh viên không được tự sửa trường sau khi đã liên kết MSSV
      if (dto.truongHocId && user.truongHocId && dto.truongHocId !== user.truongHocId) {
        throw new BadRequestException(
          'Không thể sửa Trường trên hồ sơ đã liên kết MSSV. Nếu học Song bằng / Văn bằng 2, vui lòng thêm hồ sơ học tập mới.',
        );
      }
      if (dto.administrativeClass !== undefined) {
        user.administrativeClass =
          dto.administrativeClass.trim().toUpperCase() || null;
      }
      if (dto.cohort !== undefined) {
        user.cohort = dto.cohort.trim().toUpperCase() || null;
      }
    } else {
      // Giảng viên / Admin: cho phép đổi Trường công tác mặc định tự do (hỗ trợ giảng viên dạy nhiều trường)
      if (dto.truongHocId !== undefined && dto.truongHocId !== user.truongHocId) {
        if (dto.truongHocId) {
          const truong = await this.khoTruongHoc.findOne({
            where: { id: dto.truongHocId, dangHoatDong: true },
          });
          if (!truong) {
            throw new BadRequestException('Trường học đã chọn không tồn tại.');
          }
          user.truongHocId = truong.id;
          user.schoolName = truong.tenTruong;
          // Reset khoa nếu đổi sang trường mới
          if (!dto.khoaBoMonId) {
            user.khoaBoMonId = null;
          }
        } else {
          user.truongHocId = null;
          user.khoaBoMonId = null;
        }
      } else if (dto.schoolName !== undefined && !user.truongHocId) {
        user.schoolName = dto.schoolName.trim() || null;
      }

      if (dto.khoaBoMonId !== undefined) {
        if (dto.khoaBoMonId) {
          const khoa = await this.khoKhoaBoMon.findOne({
            where: { id: dto.khoaBoMonId },
          });
          if (!khoa || (user.truongHocId && khoa.truongHocId !== user.truongHocId)) {
            throw new BadRequestException('Khoa/Bộ môn không thuộc Trường công tác đã chọn.');
          }
          user.khoaBoMonId = khoa.id;
        } else {
          user.khoaBoMonId = null;
        }
      }

      // Cập nhật SĐT (kiểm tra không trùng)
      if (dto.phoneNumber !== undefined && dto.phoneNumber.trim()) {
        const cleanPhone = dto.phoneNumber.trim();
        if (cleanPhone !== user.phoneNumber) {
          const existingPhone = await this.userRepository.findOne({
            where: { phoneNumber: cleanPhone },
          });
          if (existingPhone && existingPhone.id !== user.id) {
            throw new ConflictException(
              `Số điện thoại "${cleanPhone}" đã được sử dụng bởi tài khoản khác.`,
            );
          }
          user.phoneNumber = cleanPhone;
        }
      }
    }

    await this.userRepository.save(user);
    return this.getProfile(user.id);
  }

  /**
   * 4.1. GIẢNG VIÊN / ADMIN: Đăng nhập thật bằng Email hoặc Số điện thoại + Mật khẩu
   */
  async loginLecturer(dto: DangNhapGiangVienDto) {
    const taiKhoan = dto.taiKhoan.trim();
    const emailChuan = taiKhoan.toLowerCase();

    const user = await this.userRepository
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .leftJoinAndSelect('u.truongHoc', 'truongHoc')
      .leftJoinAndSelect('u.khoaBoMon', 'khoaBoMon')
      .where('LOWER(u.email) = :email OR u.phoneNumber = :phone', {
        email: emailChuan,
        phone: taiKhoan,
      })
      .getOne();

    if (!user || !kiemTraMatKhau(dto.matKhau, user.passwordHash)) {
      throw new UnauthorizedException(
        'Email / Số điện thoại hoặc mật khẩu không chính xác.',
      );
    }

    if (user.role === UserRole.STUDENT) {
      throw new ForbiddenException(
        'Tài khoản Sinh viên vui lòng đăng nhập trực tiếp trên Zalo Mini App.',
      );
    }

    if (user.status === UserStatus.PENDING) {
      throw new ForbiddenException(
        'Tài khoản giảng viên đang chờ Quản trị viên phê duyệt. Vui lòng thử lại sau.',
      );
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException(
        'Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ Quản trị viên.',
      );
    }

    return this.generateAuthTokens(user);
  }

  /**
   * 4.2. GIẢNG VIÊN: Tự đăng ký tài khoản (mặc định trạng thái PENDING chờ Admin duyệt)
   */
  async registerLecturer(dto: DangKyGiangVienDto) {
    const emailChuan = dto.email.trim().toLowerCase();
    const sdtChuan = dto.phoneNumber.trim();

    const trungLap = await this.userRepository.findOne({
      where: [{ email: emailChuan }, { phoneNumber: sdtChuan }],
    });
    if (trungLap) {
      if (trungLap.email?.toLowerCase() === emailChuan) {
        throw new ConflictException('Email này đã được đăng ký trong hệ thống.');
      }
      throw new ConflictException(
        'Số điện thoại này đã được đăng ký trong hệ thống.',
      );
    }

    let tenTruong: string | null = null;
    let truongHocId: string | null = null;
    let khoaBoMonId: string | null = null;

    if (dto.truongHocId) {
      const truong = await this.khoTruongHoc.findOne({
        where: { id: dto.truongHocId, dangHoatDong: true },
      });
      if (!truong) {
        throw new BadRequestException('Trường công tác đã chọn không tồn tại.');
      }
      truongHocId = truong.id;
      tenTruong = truong.tenTruong;
    }

    if (dto.khoaBoMonId) {
      const khoa = await this.khoKhoaBoMon.findOne({
        where: { id: dto.khoaBoMonId, dangHoatDong: true },
      });
      if (khoa && (!truongHocId || khoa.truongHocId === truongHocId)) {
        khoaBoMonId = khoa.id;
      }
    }

    const lecturer = this.userRepository.create({
      zaloUserId: null,
      fullName: dto.fullName.trim(),
      email: emailChuan,
      phoneNumber: sdtChuan,
      passwordHash: bamMatKhau(dto.password),
      lecturerCode: dto.lecturerCode?.trim() || null,
      verificationNote: dto.verificationNote?.trim() || null,
      truongHocId,
      khoaBoMonId,
      schoolName: tenTruong,
      role: UserRole.LECTURER,
      status: UserStatus.PENDING,
    });

    const saved = await this.userRepository.save(lecturer);
    this.logger.log(
      `Giảng viên mới đăng ký (chờ duyệt): ${saved.fullName} <${saved.email}>`,
    );

    return {
      message:
        'Đăng ký thành công! Hồ sơ của bạn đang chờ Quản trị viên xác minh và phê duyệt.',
      user: {
        id: saved.id,
        fullName: saved.fullName,
        email: saved.email,
        phoneNumber: saved.phoneNumber,
        lecturerCode: saved.lecturerCode,
        status: saved.status,
      },
    };
  }

  /**
   * 4.3. GIẢNG VIÊN / ADMIN: Đổi mật khẩu cá nhân
   */
  async changePassword(userId: string, dto: DoiMatKhauDto) {
    const user = await this.userRepository
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy tài khoản.');
    }
    if (!kiemTraMatKhau(dto.oldPassword, user.passwordHash)) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác.');
    }

    user.passwordHash = bamMatKhau(dto.newPassword);
    await this.userRepository.save(user);
    return { message: 'Đổi mật khẩu thành công.' };
  }

  /**
   * 4.4. GIẢNG VIÊN / ADMIN: Liên kết hoặc gỡ liên kết ID Zalo (tùy chọn trong Hồ sơ)
   */
  async linkZalo(userId: string, dto: LienKetZaloDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy tài khoản.');
    }
    if (user.role === UserRole.STUDENT) {
      throw new ForbiddenException(
        'Sinh viên không được phép tự thay đổi liên kết Zalo.',
      );
    }

    const cleanZaloId = dto.zaloUserId?.trim() || null;
    if (cleanZaloId) {
      const trung = await this.userRepository.findOne({
        where: { zaloUserId: cleanZaloId },
      });
      if (trung && trung.id !== user.id) {
        throw new ConflictException(
          'Tài khoản Zalo này đã được liên kết với người dùng khác.',
        );
      }
    }

    user.zaloUserId = cleanZaloId;
    await this.userRepository.save(user);
    return this.getProfile(user.id);
  }

  /**
   * 4.5. ADMIN: Lấy danh sách toàn bộ tài khoản Giảng viên & Quản trị viên
   */
  async layDanhSachGiangVienAdmin(trangThai?: UserStatus) {
    const where: any = {
      role: In([UserRole.LECTURER, UserRole.ADMIN]),
    };
    if (trangThai) {
      where.status = trangThai;
    }

    const users = await this.userRepository.find({
      where,
      relations: { truongHoc: true, khoaBoMon: true },
      order: { createdAt: 'DESC' },
    });

    return Promise.all(
      users.map(async (u) => {
        const soLopHoc = await this.classroomRepository.count({
          where: { lecturerId: u.id },
        });
        return {
          id: u.id,
          fullName: u.fullName,
          email: u.email,
          phoneNumber: u.phoneNumber,
          zaloUserId: u.zaloUserId,
          lecturerCode: u.lecturerCode,
          verificationNote: u.verificationNote,
          role: u.role,
          status: u.status,
          truongHocId: u.truongHocId,
          khoaBoMonId: u.khoaBoMonId,
          tenTruong: u.truongHoc?.tenTruong || u.schoolName || null,
          tenKhoa: u.khoaBoMon?.tenKhoa || null,
          soLopHoc,
          createdAt: u.createdAt,
        };
      }),
    );
  }

  /**
   * 4.6. ADMIN: Tạo trực tiếp tài khoản Giảng viên (hoặc Admin) ở trạng thái ACTIVE
   */
  async taoGiangVienBoiAdmin(adminUser: User, dto: TaoGiangVienAdminDto) {
    const emailChuan = dto.email.trim().toLowerCase();
    const sdtChuan = dto.phoneNumber.trim();

    const trungLap = await this.userRepository.findOne({
      where: [{ email: emailChuan }, { phoneNumber: sdtChuan }],
    });
    if (trungLap) {
      if (trungLap.email?.toLowerCase() === emailChuan) {
        throw new ConflictException('Email này đã tồn tại trong hệ thống.');
      }
      throw new ConflictException('Số điện thoại này đã tồn tại trong hệ thống.');
    }

    let truongHocId: string | null = null;
    let tenTruong: string | null = null;
    let khoaBoMonId: string | null = null;

    if (dto.truongHocId) {
      const truong = await this.khoTruongHoc.findOne({
        where: { id: dto.truongHocId, dangHoatDong: true },
      });
      if (!truong) {
        throw new BadRequestException('Trường công tác không tồn tại.');
      }
      truongHocId = truong.id;
      tenTruong = truong.tenTruong;
    }

    if (dto.khoaBoMonId) {
      const khoa = await this.khoKhoaBoMon.findOne({
        where: { id: dto.khoaBoMonId, dangHoatDong: true },
      });
      if (khoa && (!truongHocId || khoa.truongHocId === truongHocId)) {
        khoaBoMonId = khoa.id;
      }
    }

    const vaiTro =
      dto.role === UserRole.ADMIN ? UserRole.ADMIN : UserRole.LECTURER;

    const created = this.userRepository.create({
      zaloUserId: null,
      fullName: dto.fullName.trim(),
      email: emailChuan,
      phoneNumber: sdtChuan,
      passwordHash: bamMatKhau(dto.password),
      lecturerCode: dto.lecturerCode?.trim() || null,
      truongHocId,
      khoaBoMonId,
      schoolName: tenTruong,
      role: vaiTro,
      status: UserStatus.ACTIVE,
    });

    const saved = await this.userRepository.save(created);
    this.logger.log(
      `Admin ${adminUser.fullName} đã tạo tài khoản ${vaiTro}: ${saved.fullName} <${saved.email}>`,
    );

    return {
      message: `Đã tạo tài khoản ${vaiTro === UserRole.ADMIN ? 'Quản trị viên' : 'Giảng viên'} thành công.`,
      user: {
        id: saved.id,
        fullName: saved.fullName,
        email: saved.email,
        phoneNumber: saved.phoneNumber,
        lecturerCode: saved.lecturerCode,
        role: saved.role,
        status: saved.status,
        tenTruong,
      },
    };
  }

  /**
   * 4.7. ADMIN: Phê duyệt (ACTIVE), tạm khóa (SUSPENDED) hoặc đưa về chờ duyệt (PENDING)
   */
  async capNhatTrangThaiGiangVien(
    adminUser: User,
    targetId: string,
    status: UserStatus,
  ) {
    if (adminUser.id === targetId && status !== UserStatus.ACTIVE) {
      throw new BadRequestException(
        'Bạn không thể tự khóa tài khoản Quản trị viên của chính mình.',
      );
    }

    const target = await this.userRepository.findOne({
      where: { id: targetId },
    });
    if (!target || target.role === UserRole.STUDENT) {
      throw new NotFoundException('Không tìm thấy tài khoản giảng viên.');
    }

    target.status = status;
    await this.userRepository.save(target);

    const nhanTrangThai =
      status === UserStatus.ACTIVE
        ? 'đã được phê duyệt và kích hoạt'
        : status === UserStatus.SUSPENDED
        ? 'đã bị tạm khóa'
        : 'đã chuyển về chờ duyệt';

    this.logger.log(
      `Admin ${adminUser.fullName} cập nhật trạng thái ${target.email} -> ${status}`,
    );

    return {
      message: `Tài khoản ${target.fullName} ${nhanTrangThai}.`,
      id: target.id,
      status: target.status,
    };
  }

  /**
   * 4.8. ADMIN: Đặt lại mật khẩu tạm cho Giảng viên
   */
  async datLaiMatKhauBoiAdmin(
    adminUser: User,
    targetId: string,
    newPassword: string,
  ) {
    const target = await this.userRepository.findOne({
      where: { id: targetId },
    });
    if (!target || target.role === UserRole.STUDENT) {
      throw new NotFoundException('Không tìm thấy tài khoản giảng viên.');
    }

    target.passwordHash = bamMatKhau(newPassword);
    await this.userRepository.save(target);

    this.logger.log(
      `Admin ${adminUser.fullName} đã cấp mật khẩu tạm cho ${target.email || target.fullName}`,
    );

    return {
      message: `Đã cấp lại mật khẩu mới cho tài khoản ${target.fullName}.`,
    };
  }

  /**
   * 5. GIẢNG VIÊN / ADMIN: Mở khóa liên kết thiết bị Zalo khi sinh viên đổi điện thoại thật
   */
  async unlockStudentDevice(requester: User, studentId: string) {
    if (requester.role !== UserRole.LECTURER && requester.role !== UserRole.ADMIN) {
      throw new UnauthorizedException('Chỉ Giảng viên hoặc Quản trị viên mới có quyền mở khóa liên kết.');
    }

    const student = await this.userRepository.findOne({ where: { id: studentId } });
    if (!student || student.role !== UserRole.STUDENT) {
      throw new BadRequestException('Không tìm thấy hồ sơ sinh viên cần mở khóa.');
    }

    student.zaloUserId = `unlocked_${student.id}_${Date.now()}`;
    student.status = UserStatus.PENDING;
    await this.userRepository.save(student);

    this.logger.log(
      `Giảng viên/Admin ${requester.fullName} đã mở khóa liên kết Zalo cho SV ${student.studentCode}`,
    );

    return {
      message: `Đã mở khóa liên kết thiết bị cho sinh viên ${student.fullName} (${student.studentCode}). Sinh viên có thể đăng nhập lại trên máy mới.`,
      studentId: student.id,
    };
  }
}
