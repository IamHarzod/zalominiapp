import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { ZaloLoginDto } from './dto/zalo-login.dto';
import { BindStudentProfileDto } from './dto/bind-student-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { User } from '../../entities';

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
   * 4. API Dev Mode: Đăng nhập nhanh Giảng viên cho Web Dashboard
   * POST /api/v1/auth/dev-lecturer-login
   */
  @Post('dev-lecturer-login')
  @HttpCode(HttpStatus.OK)
  async devLecturerLogin() {
    const result = await this.authService.devLecturerLogin();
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
