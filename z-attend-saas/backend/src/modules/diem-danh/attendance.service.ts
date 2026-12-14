import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AttendanceSession,
  SessionStatus,
  AttendanceRecord,
  AttendanceStatus,
  Classroom,
  ClassEnrollment,
  CoSoDayHoc,
  EnrollmentStatus,
  User,
  UserRole,
  UserStatus,
} from '../../entities';
import { tinhSoPhutTre } from '../../common/utils/mui-gio.util';
import { RedisService } from '../redis/redis.service';
import { AttendanceGateway } from './attendance.gateway';
import { StartSessionDto } from './dto/start-session.dto';
import { CheckInDto } from './dto/check-in.dto';
import { ManualCheckInDto } from './dto/manual-check-in.dto';
import { calculateHaversineDistance } from './utils/haversine.util';

@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);

  constructor(
    @InjectRepository(AttendanceSession)
    private readonly sessionRepository: Repository<AttendanceSession>,
    @InjectRepository(AttendanceRecord)
    private readonly recordRepository: Repository<AttendanceRecord>,
    @InjectRepository(Classroom)
    private readonly classroomRepository: Repository<Classroom>,
    @InjectRepository(ClassEnrollment)
    private readonly enrollmentRepository: Repository<ClassEnrollment>,
    @InjectRepository(CoSoDayHoc)
    private readonly khoCoSo: Repository<CoSoDayHoc>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly redisService: RedisService,
    private readonly attendanceGateway: AttendanceGateway,
  ) {}

  /**
   * 1. GIẢNG VIÊN: Mở phiên điểm danh mới
   */
  async startSession(lecturerId: string, dto: StartSessionDto) {
    // 1. Kiểm tra lớp học có tồn tại và thuộc về giảng viên này không
    const classroom = await this.classroomRepository.findOne({
      where: { id: dto.classId },
      relations: { coSoDayHoc: true },
    });
    if (!classroom) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }
    if (classroom.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền mở điểm danh cho lớp học này.');
    }

    // 2. Nếu đang có phiên OPEN của lớp này, tự động đóng phiên cũ
    const activeSession = await this.sessionRepository.findOne({
      where: { classId: dto.classId, status: SessionStatus.OPEN },
    });
    if (activeSession) {
      activeSession.status = SessionStatus.CLOSED;
      activeSession.endTime = new Date();
      await this.sessionRepository.save(activeSession);
      this.attendanceGateway.stopQrRotation(activeSession.id);
    }

    // 3. Chụp nhanh tọa độ GPS Snapshot từ Cơ sở dạy học hoặc tọa độ truyền lên
    let coSoChon: CoSoDayHoc | null = classroom.coSoDayHoc || null;
    if (dto.coSoId) {
      coSoChon = await this.khoCoSo.findOne({
        where: { id: dto.coSoId, giangVienId: lecturerId },
      });
      if (!coSoChon) {
        throw new NotFoundException('Không tìm thấy cơ sở dạy học đã chọn.');
      }
    }

    const viDoSnapshot = Number(
      dto.sessionLat ?? coSoChon?.viDo ?? classroom.defaultLat,
    );
    const kinhDoSnapshot = Number(
      dto.sessionLong ?? coSoChon?.kinhDo ?? classroom.defaultLong,
    );
    const allowedRadius =
      dto.allowedRadius ?? coSoChon?.banKinhMacDinh ?? classroom.allowedRadius ?? 50;
    const lateThresholdMinutes = dto.lateThresholdMinutes ?? 15;
    const tenCoSoSnapshot = coSoChon?.tenCoSo || classroom.roomCode;

    const newSession = this.sessionRepository.create({
      classId: dto.classId,
      coSoId: coSoChon?.id || null,
      lichDayId: dto.lichDayId || null,
      buoiHocBuId: dto.buoiHocBuId || null,
      tenCoSoSnapshot,
      sessionNumber: dto.sessionNumber,
      startTime: new Date(),
      status: SessionStatus.OPEN,
      sessionLat: viDoSnapshot,
      sessionLong: kinhDoSnapshot,
      allowedRadius,
      lateThresholdMinutes,
    });

    const savedSession = await this.sessionRepository.save(newSession);
    this.logger.log(`Giảng viên ${lecturerId} đã mở phiên điểm danh ${savedSession.id} cho lớp ${classroom.name}`);

    // 4. Kích hoạt phát QR động mỗi 10 giây qua WebSocket & Redis (TTL 15s)
    await this.attendanceGateway.startQrRotation(savedSession.id);

    return {
      message: 'Mở phiên điểm danh thành công.',
      session: {
        id: savedSession.id,
        classId: savedSession.classId,
        className: classroom.name,
        coSoId: savedSession.coSoId,
        tenCoSoSnapshot: savedSession.tenCoSoSnapshot,
        buoiHocBuId: savedSession.buoiHocBuId,
        sessionNumber: savedSession.sessionNumber,
        startTime: savedSession.startTime,
        sessionLat: Number(savedSession.sessionLat),
        sessionLong: Number(savedSession.sessionLong),
        allowedRadius: savedSession.allowedRadius,
        lateThresholdMinutes: savedSession.lateThresholdMinutes,
        status: savedSession.status,
      },
    };
  }

  /**
   * 2. GIẢNG VIÊN: Đóng phiên điểm danh
   */
  async closeSession(lecturerId: string, sessionId: string) {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: { classroom: true },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên điểm danh.');
    }
    if (session.classroom.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền đóng phiên điểm danh này.');
    }
    if (session.status === SessionStatus.CLOSED) {
      return { message: 'Phiên điểm danh này đã được đóng trước đó.', session };
    }

    // Cập nhật trạng thái
    session.status = SessionStatus.CLOSED;
    session.endTime = new Date();
    await this.sessionRepository.save(session);

    // Dừng phát QR qua WebSocket
    this.attendanceGateway.stopQrRotation(session.id);

    // Đếm tổng số sinh viên đã điểm danh
    const totalPresent = await this.recordRepository.count({
      where: { sessionId: session.id },
    });

    return {
      message: 'Đã đóng phiên điểm danh thành công.',
      sessionId: session.id,
      status: session.status,
      endTime: session.endTime,
      totalPresent,
    };
  }

  /**
   * 3. SINH VIÊN: Quét mã QR & Gửi GPS điểm danh (CORE CHỐNG GIAN LẬN KÉP)
   */
  async checkIn(studentUser: User, dto: CheckInDto) {
    // Chỉ tài khoản vai trò Sinh viên mới được phép check-in
    if (studentUser.role !== UserRole.STUDENT) {
      throw new ForbiddenException('Chỉ tài khoản Sinh viên mới có quyền thực hiện điểm danh.');
    }

    // 1. Chống spam: Dùng Distributed Lock trên Redis (khoảng cách 3s giữa các lần bấm)
    const lockKey = `lock:checkin:${studentUser.id}:${dto.sessionId}`;
    const acquired = await this.redisService.acquireLock(lockKey, 3);
    if (!acquired) {
      throw new BadRequestException('Thao tác quá nhanh. Vui lòng đợi trong giây lát!');
    }

    try {
      // 2. Kiểm tra phiên điểm danh có đang MỞ hay không
      const session = await this.sessionRepository.findOne({
        where: { id: dto.sessionId },
      });
      if (!session) {
        throw new NotFoundException('Phiên điểm danh không tồn tại.');
      }
      if (session.status !== SessionStatus.OPEN) {
        throw new BadRequestException('Phiên điểm danh này đã kết thúc hoặc bị hủy.');
      }

      // 2.5. BẮT BUỘC GHI DANH LỚP: Kiểm tra sinh viên có nằm trong danh sách lớp không
      const enrollment = await this.enrollmentRepository.findOne({
        where: {
          classId: session.classId,
          studentId: studentUser.id,
          status: EnrollmentStatus.ENROLLED,
        },
      });
      if (!enrollment) {
        throw new ForbiddenException({
          statusCode: 403,
          error: 'NOT_ENROLLED',
          message: 'Bạn chưa đăng ký vào lớp học phần này. Vui lòng đăng ký lớp trước khi điểm danh!',
        });
      }

      // 3. BẪY GIAN LẬN LỚP 1: Kiểm tra QR Token trên Redis (chu kỳ 10s + cửa sổ trễ 5s = TTL 15s)
      const isValidQr = await this.redisService.isValidQrToken(dto.sessionId, dto.qrToken);
      if (!isValidQr) {
        throw new BadRequestException(
          'Mã QR đã hết hạn hoặc không hợp lệ. Vui lòng quét lại mã QR mới hiển thị trên màn chiếu!',
        );
      }

      // 4. BẪY GIAN LẬN LỚP 2: Kiểm tra khoảng cách địa lý GPS Haversine (ép kiểu Number cho DECIMAL)
      const distanceMeters = calculateHaversineDistance(
        Number(session.sessionLat),
        Number(session.sessionLong),
        Number(dto.clientLat),
        Number(dto.clientLong),
      );

      if (distanceMeters > session.allowedRadius) {
        this.logger.warn(
          `CẢNH BÁO GIAN LẬN VỊ TRÍ: SV ${studentUser.studentCode} (${studentUser.fullName}) cách phòng học ${distanceMeters}m (Giới hạn: ${session.allowedRadius}m).`,
        );
        throw new ForbiddenException(
          `Vị trí của bạn đang cách phòng học ${distanceMeters} mét, vượt quá bán kính cho phép (${session.allowedRadius}m). Bạn phải có mặt trong phòng học để điểm danh!`,
        );
      }

      // 5. BẪY GIAN LẬN LỚP 3: Chống điểm danh trùng trong cùng 1 buổi
      const existingRecord = await this.recordRepository.findOne({
        where: {
          sessionId: dto.sessionId,
          studentId: studentUser.id,
        },
      });
      if (existingRecord) {
        throw new ConflictException('Bạn đã điểm danh thành công trong buổi học này rồi.');
      }

      // 6. Tự động phân loại PRESENT / LATE theo ngưỡng phút của phiên (chuẩn múi giờ VN)
      const elapsedMinutes = tinhSoPhutTre(session.startTime);
      const lateThreshold = session.lateThresholdMinutes || 15;
      const attendanceStatus =
        elapsedMinutes > lateThreshold ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

      // 7. Ghi nhận kết quả điểm danh vào cơ sở dữ liệu
      const record = this.recordRepository.create({
        sessionId: dto.sessionId,
        studentId: studentUser.id,
        checkinTime: new Date(),
        clientLat: dto.clientLat,
        clientLong: dto.clientLong,
        distanceMeters,
        status: attendanceStatus,
      });

      const savedRecord = await this.recordRepository.save(record);
      this.logger.log(
        `✅ ĐIỂM DANH THÀNH CÔNG (${attendanceStatus}): SV ${studentUser.studentCode} | Khoảng cách: ${distanceMeters}m`,
      );

      // 8. Bắn thông báo Realtime lên màn chiếu của Giảng viên qua WebSocket
      this.attendanceGateway.notifyStudentCheckin(dto.sessionId, {
        studentId: studentUser.id,
        studentCode: studentUser.studentCode || '',
        fullName: studentUser.fullName,
        checkinTime: savedRecord.checkinTime,
        distanceMeters,
        status: savedRecord.status,
      });

      return {
        success: true,
        message:
          attendanceStatus === AttendanceStatus.LATE
            ? 'Điểm danh thành công (Đi muộn)!'
            : 'Điểm danh thành công!',
        record: {
          id: savedRecord.id,
          checkinTime: savedRecord.checkinTime,
          distanceMeters,
          status: savedRecord.status,
        },
      };
    } finally {
      // Giải phóng khóa Redis
      await this.redisService.releaseLock(lockKey);
    }
  }

  /**
   * 4. Lấy chi tiết phiên điểm danh và danh sách sinh viên có mặt
   */
  async getSessionDetails(sessionId: string) {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: { classroom: true, records: { student: true } },
    });

    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên điểm danh.');
    }

    return {
      session: {
        id: session.id,
        className: session.classroom.name,
        roomCode: session.classroom.roomCode,
        sessionNumber: session.sessionNumber,
        status: session.status,
        startTime: session.startTime,
        endTime: session.endTime,
        sessionLat: session.sessionLat,
        sessionLong: session.sessionLong,
        allowedRadius: session.allowedRadius,
      },
      totalPresent: session.records?.length || 0,
      attendees:
        session.records?.map((rec) => ({
          studentId: rec.studentId,
          studentCode: rec.student?.studentCode,
          fullName: rec.student?.fullName,
          checkinTime: rec.checkinTime,
          distanceMeters: rec.distanceMeters,
          status: rec.status,
        })) || [],
    };
  }

  /**
   * 5. SINH VIÊN: Lấy danh sách các lớp học phần đang mở để đăng ký
   * - Chặt theo Trường (truong_hoc_id)
   * - Linh hoạt theo Khoa: ưu tiên lớp cùng khoa lên đầu, cho phép đăng ký môn liên khoa cùng trường
   */
  async getAvailableClasses(studentId: string) {
    const student = await this.userRepository.findOne({ where: { id: studentId } });

    const qb = this.classroomRepository
      .createQueryBuilder('cls')
      .leftJoinAndSelect('cls.lecturer', 'lecturer')
      .leftJoinAndSelect('cls.truongHoc', 'truongHoc')
      .leftJoinAndSelect('cls.khoaBoMon', 'khoaBoMon')
      .orderBy('cls.created_at', 'DESC');

    if (student?.truongHocId) {
      qb.where('cls.truong_hoc_id = :truongId OR cls.truong_hoc_id IS NULL', {
        truongId: student.truongHocId,
      });
    }

    let classes = await qb.getMany();

    // Tự động tạo 2 lớp mẫu nếu hệ thống chưa có lớp nào để sinh viên test ngay
    if (classes.length === 0 && !student?.truongHocId) {
      let demoLecturer = await this.userRepository.findOne({
        where: { zaloUserId: 'demo_lecturer_01' },
      });
      if (!demoLecturer) {
        demoLecturer = await this.userRepository.save(
          this.userRepository.create({
            zaloUserId: 'demo_lecturer_01',
            fullName: 'TS. Nguyễn Văn Giảng',
            phoneNumber: '0909000111',
            role: UserRole.LECTURER,
            status: UserStatus.ACTIVE,
          }),
        );
      }

      await this.classroomRepository.save([
        this.classroomRepository.create({
          code: 'IT001_K15',
          name: 'Phát triển Ứng dụng Di động (Zalo Mini App)',
          lecturerId: demoLecturer.id,
          truongHocId: demoLecturer.truongHocId,
          khoaBoMonId: demoLecturer.khoaBoMonId,
          roomCode: 'Phòng B2.04',
          defaultLat: 10.7769,
          defaultLong: 106.7009,
          allowedRadius: 100,
        }),
        this.classroomRepository.create({
          code: 'SE104_N2',
          name: 'Nhập môn Công nghệ Phần mềm',
          lecturerId: demoLecturer.id,
          truongHocId: demoLecturer.truongHocId,
          khoaBoMonId: demoLecturer.khoaBoMonId,
          roomCode: 'Phòng A102',
          defaultLat: 10.7769,
          defaultLong: 106.7009,
          allowedRadius: 100,
        }),
      ]);

      classes = await qb.getMany();
    }

    const myEnrolls = await this.enrollmentRepository.find({
      where: { studentId, status: EnrollmentStatus.ENROLLED },
    });
    const enrolledIds = new Set(myEnrolls.map((e) => e.classId));

    // Sắp xếp ưu tiên lớp cùng Khoa lên trên
    const mapped = classes.map((cls) => ({
      id: cls.id,
      code: cls.code,
      name: cls.name,
      roomCode: cls.roomCode,
      lecturerName: cls.lecturer?.fullName || 'Giảng viên',
      truongHocId: cls.truongHocId,
      tenTruong: cls.truongHoc?.tenTruong || null,
      khoaBoMonId: cls.khoaBoMonId,
      tenKhoa: cls.khoaBoMon?.tenKhoa || null,
      cungKhoa: Boolean(
        student?.khoaBoMonId && cls.khoaBoMonId === student.khoaBoMonId,
      ),
      totalSessions: cls.totalSessions,
      isEnrolled: enrolledIds.has(cls.id),
    }));

    mapped.sort((a, b) => Number(b.cungKhoa) - Number(a.cungKhoa));
    return mapped;
  }

  /**
   * 6. SINH VIÊN: Lấy danh sách các lớp đã đăng ký tham gia
   */
  async getMyEnrolledClasses(studentId: string) {
    const enrolls = await this.enrollmentRepository.find({
      where: { studentId, status: EnrollmentStatus.ENROLLED },
      order: { enrolledAt: 'DESC' },
    });

    const result: any[] = [];
    for (const e of enrolls) {
      const cls = await this.classroomRepository.findOne({
        where: { id: e.classId },
        relations: { lecturer: true },
      });
      if (cls) {
        result.push({
          id: cls.id,
          code: cls.code,
          name: cls.name,
          roomCode: cls.roomCode,
          lecturerName: cls.lecturer?.fullName || 'Giảng viên',
          totalSessions: cls.totalSessions,
          enrolledAt: e.enrolledAt,
        });
      }
    }
    return result;
  }

  /**
   * 7. SINH VIÊN: Đăng ký tham gia vào 1 lớp học đã tồn tại
   */
  async enrollClass(studentId: string, classId: string) {
    const [cls, student] = await Promise.all([
      this.classroomRepository.findOne({ where: { id: classId } }),
      this.userRepository.findOne({ where: { id: studentId } }),
    ]);
    if (!cls) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }

    // Chặn sinh viên đăng ký lớp thuộc Trường khác
    if (student?.truongHocId && cls.truongHocId && student.truongHocId !== cls.truongHocId) {
      throw new BadRequestException(
        'Lớp học phần này thuộc trường khác. Nếu bạn học Song bằng / Văn bằng 2, vui lòng chuyển sang hồ sơ tương ứng trước khi đăng ký.',
      );
    }

    const existing = await this.enrollmentRepository.findOne({
      where: { studentId, classId },
    });
    if (existing) {
      return { message: 'Bạn đã đăng ký lớp học này rồi.', classId };
    }

    const enrollment = this.enrollmentRepository.create({
      studentId,
      studentCode: student?.studentCode || null,
      fullName: student?.fullName || null,
      phoneNumber: student?.phoneNumber || null,
      classId,
      status: EnrollmentStatus.ENROLLED,
    });
    await this.enrollmentRepository.save(enrollment);

    return {
      message: `Đăng ký lớp "${cls.name}" thành công!`,
      classId: cls.id,
    };
  }

  /**
   * 8. GIẢNG VIÊN: Điểm danh tay dự phòng cho sinh viên mất sóng / lỗi GPS
   */
  async manualCheckIn(lecturerId: string, dto: ManualCheckInDto) {
    const session = await this.sessionRepository.findOne({
      where: { id: dto.sessionId },
      relations: { classroom: true },
    });
    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên điểm danh.');
    }
    if (session.classroom.lecturerId !== lecturerId) {
      throw new ForbiddenException('Bạn không có quyền điểm danh tay cho lớp học này.');
    }

    const cleanCode = dto.studentCode.trim().toUpperCase();
    const student = await this.userRepository.findOne({
      where: { studentCode: cleanCode },
    });
    if (!student) {
      throw new NotFoundException(`Không tìm thấy sinh viên với MSSV "${cleanCode}".`);
    }

    const existing = await this.recordRepository.findOne({
      where: { sessionId: session.id, studentId: student.id },
    });
    if (existing) {
      throw new ConflictException(`Sinh viên ${cleanCode} đã được điểm danh trong buổi này.`);
    }

    const status = dto.status || AttendanceStatus.PRESENT;
    const record = this.recordRepository.create({
      sessionId: session.id,
      studentId: student.id,
      checkinTime: new Date(),
      clientLat: session.sessionLat,
      clientLong: session.sessionLong,
      distanceMeters: 0,
      status,
    });
    const saved = await this.recordRepository.save(record);

    this.attendanceGateway.notifyStudentCheckin(session.id, {
      studentId: student.id,
      studentCode: student.studentCode || cleanCode,
      fullName: student.fullName,
      checkinTime: saved.checkinTime,
      distanceMeters: 0,
      status: saved.status,
    });

    return {
      message: `Đã điểm danh tay thành công cho SV ${student.fullName} (${cleanCode}).`,
      record: saved,
    };
  }
}
