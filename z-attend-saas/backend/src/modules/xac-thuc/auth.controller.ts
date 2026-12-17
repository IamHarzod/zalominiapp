import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { ZaloLoginDto } from './dto/zalo-login.dto';
import { BindStudentProfileDto } from './dto/bind-student-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { DangNhapGiangVienDto } from './dto/dang-nhap-giang-vien.dto';
import { DangKyGiangVienDto } from './dto/dang-ky-giang-vien.dto';
import { TaoGiangVienAdminDto } from './dto/tao-giang-vien-admin.dto';
import {
  CapNhatTrangThaiGiangVienDto,
  DatLaiMatKhauAdminDto,
  DoiMatKhauDto,
  LienKetZaloDto,
} from './dto/quan-ly-giang-vien.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PhanQuyenGuard } from './guards/phan-quyen.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { VaiTro } from './decorators/vai-tro.decorator';
import { User, UserRole, UserStatus } from '../../entities';

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 1. API Xác thực Đăng nhập từ Zalo Mini App
   * POST /api/v1/auth/zalo/login
   */
  @Post('zalo/login')
  @HttpCode(HttpStatus.OK)
  async loginWithZalo(@Body() dto: ZaloLoginDto) {
    const result = await this.authService.loginWithZalo(dto);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 2. API Khóa cứng Định danh Sinh viên (MSSV + SĐT + Zalo User ID)
   * Yêu cầu Bearer tempToken gửi trong Header Authorization
   * POST /api/v1/auth/student/bind-profile
   */
  @Post('student/bind-profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async bindStudentProfile(
    @CurrentUser() tempUser: any,
    @Body() dto: BindStudentProfileDto,
  ) {
    const result = await this.authService.bindStudentProfile(tempUser, dto);
    return {
      statusCode: HttpStatus.CREATED,
      data: result,
    };
  }

  /**
   * 3. API Lấy thông tin cá nhân hiện tại
   * Yêu cầu Bearer AccessToken chính thức
   * GET /api/v1/auth/me
   */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser('id') userId: string) {
    const result = await this.authService.getProfile(userId);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 3.5. API Cập nhật thông tin cá nhân
   * PATCH /api/v1/auth/profile
   */
  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    const result = await this.authService.updateProfile(userId, dto);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 4.1. GIẢNG VIÊN / ADMIN: Đăng nhập bằng Email hoặc SĐT + Mật khẩu
   * POST /api/v1/auth/lecturer/login
   */
  @Post('lecturer/login')
  @HttpCode(HttpStatus.OK)
  async loginLecturer(@Body() dto: DangNhapGiangVienDto) {
    const result = await this.authService.loginLecturer(dto);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 4.2. GIẢNG VIÊN: Tự đăng ký tài khoản (mặc định PENDING chờ Admin duyệt)
   * POST /api/v1/auth/lecturer/register
   */
  @Post('lecturer/register')
  @HttpCode(HttpStatus.CREATED)
  async registerLecturer(@Body() dto: DangKyGiangVienDto) {
    const result = await this.authService.registerLecturer(dto);
    return {
      statusCode: HttpStatus.CREATED,
      data: result,
    };
  }

  /**
   * 4.3. GIẢNG VIÊN / ADMIN: Đổi mật khẩu cá nhân
   * PATCH /api/v1/auth/change-password
   */
  @Patch('change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: DoiMatKhauDto,
  ) {
    const result = await this.authService.changePassword(userId, dto);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 4.4. GIẢNG VIÊN / ADMIN: Liên kết hoặc gỡ liên kết ID Zalo tùy chọn
   * PATCH /api/v1/auth/link-zalo
   */
  @Patch('link-zalo')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async linkZalo(
    @CurrentUser('id') userId: string,
    @Body() dto: LienKetZaloDto,
  ) {
    const result = await this.authService.linkZalo(userId, dto);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 4.5. ADMIN: Lấy danh sách tài khoản Giảng viên & Quản trị viên
   * GET /api/v1/auth/admin/lecturers?status=PENDING|ACTIVE|SUSPENDED
   */
  @Get('admin/lecturers')
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  async layDanhSachGiangVien(@Query('status') status?: UserStatus) {
    const result = await this.authService.layDanhSachGiangVienAdmin(status);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 4.6. ADMIN: Tạo trực tiếp tài khoản Giảng viên (hoặc Admin)
   * POST /api/v1/auth/admin/lecturers
   */
  @Post('admin/lecturers')
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async taoGiangVienBoiAdmin(
    @CurrentUser() adminUser: User,
    @Body() dto: TaoGiangVienAdminDto,
  ) {
    const result = await this.authService.taoGiangVienBoiAdmin(adminUser, dto);
    return {
      statusCode: HttpStatus.CREATED,
      data: result,
    };
  }

  /**
   * 4.7. ADMIN: Phê duyệt / Tạm khóa tài khoản Giảng viên
   * PATCH /api/v1/auth/admin/lecturers/:id/status
   */
  @Patch('admin/lecturers/:id/status')
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async capNhatTrangThaiGiangVien(
    @CurrentUser() adminUser: User,
    @Param('id') targetId: string,
    @Body() dto: CapNhatTrangThaiGiangVienDto,
  ) {
    const result = await this.authService.capNhatTrangThaiGiangVien(
      adminUser,
      targetId,
      dto.status,
    );
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 4.8. ADMIN: Cấp lại mật khẩu tạm cho Giảng viên
   * PATCH /api/v1/auth/admin/lecturers/:id/reset-password
   */
  @Patch('admin/lecturers/:id/reset-password')
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async datLaiMatKhauBoiAdmin(
    @CurrentUser() adminUser: User,
    @Param('id') targetId: string,
    @Body() dto: DatLaiMatKhauAdminDto,
  ) {
    const result = await this.authService.datLaiMatKhauBoiAdmin(
      adminUser,
      targetId,
      dto.newPassword,
    );
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * 5. GIẢNG VIÊN / ADMIN: Mở khóa liên kết thiết bị Zalo khi sinh viên đổi điện thoại
   * PATCH /api/v1/auth/admin/unlock-student/:studentId
   */
  @Patch('admin/unlock-student/:studentId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async unlockStudentDevice(
    @CurrentUser() requester: User,
    @Param('studentId') studentId: string,
  ) {
    const result = await this.authService.unlockStudentDevice(requester, studentId);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }
}
