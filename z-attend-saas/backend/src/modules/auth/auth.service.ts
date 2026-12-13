import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole, UserStatus } from '../../entities';
import { ZaloService } from '../zalo/zalo.service';
import { ZaloLoginDto } from './dto/zalo-login.dto';
import { BindStudentProfileDto } from './dto/bind-student-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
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

    // 2.2. MSSV đã bị ai chiếm trước chưa?
    // (Nếu là hồ sơ PENDING do Giảng viên Import Excel trước hoặc vừa được mở khóa thiết bị thì cho phép liên kết vào chính hồ sơ đó)
    const existingStudentCode = await this.userRepository.findOne({
      where: { studentCode: cleanStudentCode },
    });
    const isClaimablePreImported =
      existingStudentCode &&
      (existingStudentCode.status === UserStatus.PENDING ||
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

    // 3. Khởi tạo hoặc cập nhật hồ sơ Sinh viên (Khóa cứng vĩnh viễn + Lưu Trường, Lớp & Khóa)
    let savedUser: User;
    if (isClaimablePreImported && existingStudentCode) {
      existingStudentCode.zaloUserId = tempUser.zaloUserId;
      existingStudentCode.phoneNumber = phoneNumber;
      existingStudentCode.fullName = cleanFullName;
      existingStudentCode.schoolName = dto.schoolName.trim();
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
        schoolName: dto.schoolName.trim(),
        administrativeClass: dto.administrativeClass.trim().toUpperCase(),
        cohort: dto.cohort.trim().toUpperCase(),
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
      });
      savedUser = await this.userRepository.save(newUser);
    }
    this.logger.log(
      `Đã khóa cứng thành công Sinh viên: ${savedUser.fullName} | MSSV: ${savedUser.studentCode} | ZaloID: ${savedUser.zaloUserId} | SĐT: ${savedUser.phoneNumber}`,
    );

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
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản.');
    }

    return {
      id: user.id,
      zaloUserId: user.zaloUserId,
      studentCode: user.studentCode,
      fullName: user.fullName,
      schoolName: user.schoolName,
      administrativeClass: user.administrativeClass,
      cohort: user.cohort,
      phoneNumber: user.phoneNumber,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    };
  }

  /**
   * 3.5. API: Cập nhật thông tin cá nhân (Sinh viên bị khóa cứng MSSV, SĐT, Zalo ID; Giảng viên được sửa SĐT)
   */
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản.');
    }

    if (dto.fullName !== undefined && dto.fullName.trim()) {
      user.fullName = dto.fullName.trim();
    }
    if (dto.schoolName !== undefined) {
      user.schoolName = dto.schoolName.trim() || null;
    }
    if (dto.avatarUrl !== undefined) {
      user.avatarUrl = dto.avatarUrl.trim() || null;
    }

    if (user.role === UserRole.STUDENT) {
      // Sinh viên chỉ được sửa Lớp hành chính & Khóa học; MSSV, SĐT và Zalo ID khóa cứng chống gian lận
      if (dto.administrativeClass !== undefined) {
        user.administrativeClass =
          dto.administrativeClass.trim().toUpperCase() || null;
      }
      if (dto.cohort !== undefined) {
        user.cohort = dto.cohort.trim().toUpperCase() || null;
      }
    } else {
      // Giảng viên / Admin được phép cập nhật SĐT (kiểm tra không trùng)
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

    const saved = await this.userRepository.save(user);
    return {
      id: saved.id,
      zaloUserId: saved.zaloUserId,
      studentCode: saved.studentCode,
      fullName: saved.fullName,
      schoolName: saved.schoolName,
      administrativeClass: saved.administrativeClass,
      cohort: saved.cohort,
      phoneNumber: saved.phoneNumber,
      avatarUrl: saved.avatarUrl,
      role: saved.role,
      status: saved.status,
      createdAt: saved.createdAt,
    };
  }

  /**
   * 4. Dev Mode: Đăng nhập nhanh tài khoản Giảng viên Demo cho Web Dashboard
   */
  async devLecturerLogin() {
    let lecturer = await this.userRepository.findOne({
      where: { zaloUserId: 'demo_lecturer_01' },
    });

    if (!lecturer) {
      lecturer = this.userRepository.create({
        zaloUserId: 'demo_lecturer_01',
        fullName: 'TS. Nguyễn Văn Giảng',
        phoneNumber: '0909000111',
        role: UserRole.LECTURER,
        status: UserStatus.ACTIVE,
      });
      lecturer = await this.userRepository.save(lecturer);
    }

    return this.generateAuthTokens(lecturer);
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
