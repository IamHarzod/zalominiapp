import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { StartSessionDto } from './dto/start-session.dto';
import { CheckInDto } from './dto/check-in.dto';
import { ManualCheckInDto } from './dto/manual-check-in.dto';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { CurrentUser } from '../xac-thuc/decorators/current-user.decorator';
import { User } from '../../entities';

@Controller('api/v1/attendance')
@UseGuards(JwtAuthGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  /**
   * GIẢNG VIÊN: Bắt đầu phiên điểm danh
   * POST /api/v1/attendance/sessions/start
   */
  @Post('sessions/start')
  @HttpCode(HttpStatus.CREATED)
  async startSession(
    @CurrentUser('id') lecturerId: string,
    @Body() dto: StartSessionDto,
  ) {
    const result = await this.attendanceService.startSession(lecturerId, dto);
    return {
      statusCode: HttpStatus.CREATED,
      data: result,
    };
  }

  /**
   * GIẢNG VIÊN: Đóng phiên điểm danh
   * POST /api/v1/attendance/sessions/:id/close
   */
  @Post('sessions/:id/close')
  @HttpCode(HttpStatus.OK)
  async closeSession(
    @CurrentUser('id') lecturerId: string,
    @Param('id') sessionId: string,
  ) {
    const result = await this.attendanceService.closeSession(lecturerId, sessionId);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * GIẢNG VIÊN: Lấy phiên điểm danh đang mở gần nhất (khôi phục khi F5 / chuyển tab)
   * GET /api/v1/attendance/sessions/active
   */
  @Get('sessions/active')
  async getActiveSession(@CurrentUser('id') lecturerId: string) {
    const result =
      await this.attendanceService.getActiveSessionForLecturer(lecturerId);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * Lấy thông tin chi tiết phiên điểm danh & Danh sách sinh viên có mặt
   * GET /api/v1/attendance/sessions/:id
   */
  @Get('sessions/:id')
  async getSessionDetails(@Param('id') sessionId: string) {
    const result = await this.attendanceService.getSessionDetails(sessionId);
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  /**
   * SINH VIÊN: Quét mã QR & Gửi GPS điểm danh
   * POST /api/v1/attendance/check-in
   */
  @Post('check-in')
  @HttpCode(HttpStatus.CREATED)
  async checkIn(
    @CurrentUser() studentUser: User,
    @Body() dto: CheckInDto,
  ) {
    const result = await this.attendanceService.checkIn(studentUser, dto);
    return {
      statusCode: HttpStatus.CREATED,
      data: result,
    };
  }

  /**
   * SINH VIÊN: Xem các lớp học đang mở trong trường để đăng ký
   * GET /api/v1/attendance/available-classes
   */
  @Get('available-classes')
  async getAvailableClasses(
    @CurrentUser('id') studentId: string,
    @Query('hoSoId') hoSoId?: string,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.attendanceService.getAvailableClasses(studentId, hoSoId),
    };
  }

  /**
   * SINH VIÊN: Xem danh sách các lớp đã đăng ký tham gia (tách theo hồ sơ nếu truyền hoSoId)
   * GET /api/v1/attendance/my-classes
   */
  @Get('my-classes')
  async getMyClasses(
    @CurrentUser('id') studentId: string,
    @Query('hoSoId') hoSoId?: string,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.attendanceService.getMyEnrolledClasses(studentId, hoSoId),
    };
  }

  /**
   * SINH VIÊN: Xem lịch sử điểm danh cá nhân (tab Chuyên cần)
   * GET /api/v1/attendance/my-history
   */
  @Get('my-history')
  async getMyHistory(@CurrentUser('id') studentId: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.attendanceService.getMyHistory(studentId),
    };
  }

  /**
   * SINH VIÊN: Đăng ký tham gia vào lớp học đã tồn tại
   * POST /api/v1/attendance/enroll
   */
  @Post('enroll')
  @HttpCode(HttpStatus.CREATED)
  async enrollClass(
    @CurrentUser('id') studentId: string,
    @Body('classId') classId: string,
    @Body('hoSoId') hoSoId?: string,
  ) {
    return {
      statusCode: HttpStatus.CREATED,
      data: await this.attendanceService.enrollClass(studentId, classId, hoSoId),
    };
  }

  /**
   * GIẢNG VIÊN: Điểm danh tay dự phòng cho sinh viên lỗi GPS
   * POST /api/v1/attendance/manual-check-in
   */
  @Post('manual-check-in')
  @HttpCode(HttpStatus.CREATED)
  async manualCheckIn(
    @CurrentUser('id') lecturerId: string,
    @Body() dto: ManualCheckInDto,
  ) {
    return {
      statusCode: HttpStatus.CREATED,
      data: await this.attendanceService.manualCheckIn(lecturerId, dto),
    };
  }
}
