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
  HoSoSinhVien,
  TruongHoc,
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
  private readonly autoCloseTimers = new Map<string, NodeJS.Timeout>();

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
    @InjectRepository(HoSoSinhVien)
    private readonly khoHoSoSinhVien: Repository<HoSoSinhVien>,
    @InjectRepository(TruongHoc)
    private readonly khoTruongHoc: Repository<TruongHoc>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly redisService: RedisService,
    private readonly attendanceGateway: AttendanceGateway,
  ) { }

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

    // 5. Hẹn giờ tự động tắt QR và chốt vắng (ABSENT) khi hết thời gian mở QR
    const expiresAt = new Date(
      savedSession.startTime.getTime() + lateThresholdMinutes * 60 * 1000,
    );
    const oldTimer = this.autoCloseTimers.get(savedSession.id);
    if (oldTimer) clearTimeout(oldTimer);
    const autoTimer = setTimeout(() => {
      void this.dongPhienVaChotVang(savedSession.id, 'AUTO_EXPIRED').catch((err) => {
        this.logger.error(
          `Lỗi tự động đóng phiên ${savedSession.id}: ${err?.message}`,
        );
      });
    }, lateThresholdMinutes * 60 * 1000);
    this.autoCloseTimers.set(savedSession.id, autoTimer);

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
        expiresAt,
        sessionLat: Number(savedSession.sessionLat),
        sessionLong: Number(savedSession.sessionLong),
        allowedRadius: savedSession.allowedRadius,
        lateThresholdMinutes: savedSession.lateThresholdMinutes,
        status: savedSession.status,
      },
    };
  }

  /**
   * Đóng phiên (thủ công hoặc hết giờ tự động), tắt QR và tự động chốt ABSENT cho sinh viên chưa quét mã
   */
  async dongPhienVaChotVang(
    sessionId: string,
    reason: 'MANUAL' | 'AUTO_EXPIRED' = 'MANUAL',
  ) {
    const timer = this.autoCloseTimers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.autoCloseTimers.delete(sessionId);
    }

    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
    });
    if (!session) return null;

    if (session.status !== SessionStatus.CLOSED) {
      session.status = SessionStatus.CLOSED;
      session.endTime = new Date();
      await this.sessionRepository.save(session);
    }

    const [enrollments, existingRecords] = await Promise.all([
      this.enrollmentRepository.find({
        where: { classId: session.classId, status: EnrollmentStatus.ENROLLED },
      }),
      this.recordRepository.find({
        where: { sessionId: session.id },
      }),
    ]);

    const daDiemDanhIds = new Set(existingRecords.map((r) => r.studentId));
    const banGhiVang: AttendanceRecord[] = [];
    for (const enroll of enrollments) {
      if (!enroll.studentId || daDiemDanhIds.has(enroll.studentId)) continue;
      banGhiVang.push(
        this.recordRepository.create({
          sessionId: session.id,
          studentId: enroll.studentId,
          checkinTime: session.endTime || new Date(),
          clientLat: Number(session.sessionLat),
          clientLong: Number(session.sessionLong),
          distanceMeters: 0,
          status: AttendanceStatus.ABSENT,
        }),
      );
      daDiemDanhIds.add(enroll.studentId);
    }

    if (banGhiVang.length > 0) {
      await this.recordRepository.save(banGhiVang);
    }

    this.attendanceGateway.stopQrRotation(session.id, {
      reason,
      absentCount: banGhiVang.length,
    });

    const totalPresent = existingRecords.filter(
      (r) => r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.LATE,
    ).length;

    this.logger.log(
      `Đã đóng phiên ${session.id} (${reason}) — Có mặt: ${totalPresent}, Chốt vắng (ABSENT): ${banGhiVang.length}`,
    );

    return {
      sessionId: session.id,
      status: session.status,
      endTime: session.endTime,
      totalPresent,
      absentCount: banGhiVang.length,
      reason,
    };
  }

  /**
   * 2. GIẢNG VIÊN: Đóng phiên điểm danh thủ công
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

    const summary = await this.dongPhienVaChotVang(session.id, 'MANUAL');
    return {
      message: 'Đã đóng phiên điểm danh và chốt vắng cho sinh viên chưa quét mã.',
      ...summary,
    };
  }

  /**
   * 2.5. GIẢNG VIÊN: Lấy phiên điểm danh đang mở (OPEN) gần nhất để khôi phục khi F5 / quay lại tab
   */
  async getActiveSessionForLecturer(lecturerId: string) {
    const session = await this.sessionRepository
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.classroom', 'classroom')
      .where('classroom.lecturerId = :lecturerId', { lecturerId })
      .andWhere('session.status = :status', { status: SessionStatus.OPEN })
      .orderBy('session.startTime', 'DESC')
      .getOne();

    if (!session) {
      return null;
    }

    const lateMinutes = Number(session.lateThresholdMinutes || 15);
    const expiresAt = new Date(
      new Date(session.startTime).getTime() + lateMinutes * 60 * 1000,
    );
    const remainingSeconds = Math.max(
      0,
      Math.floor((expiresAt.getTime() - Date.now()) / 1000),
    );

    if (remainingSeconds <= 0) {
      await this.dongPhienVaChotVang(session.id, 'AUTO_EXPIRED');
      return null;
    }

    const records = await this.recordRepository.find({
      where: { sessionId: session.id },
      relations: { student: true },
      order: { checkinTime: 'DESC' },
    });

    const attendees = records
      .filter((r) => r.status !== AttendanceStatus.ABSENT)
      .map((r) => ({
        studentId: r.studentId,
        studentCode: r.student?.studentCode || '---',
        fullName: r.student?.fullName || 'Sinh viên',
        checkinTime: r.checkinTime,
        distanceMeters: Number(r.distanceMeters ?? 0),
        status: r.status,
      }));

    return {
      session: {
        id: session.id,
        classId: session.classId,
        className: session.classroom?.name,
        coSoId: session.coSoId,
        tenCoSoSnapshot: session.tenCoSoSnapshot,
        buoiHocBuId: session.buoiHocBuId,
        sessionNumber: session.sessionNumber,
        startTime: session.startTime,
        expiresAt,
        remainingSeconds,
        sessionLat: Number(session.sessionLat),
        sessionLong: Number(session.sessionLong),
        allowedRadius: session.allowedRadius,
        lateThresholdMinutes: lateMinutes,
        status: session.status,
      },
      attendees,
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
   * Giải quyết hồ sơ học tập (Văn bằng chính hoặc Song bằng / VB2) để lọc lớp chính xác
   */
  private async giaiQuyetHoSoSinhVien(studentId: string, hoSoId?: string) {
    const student = await this.userRepository.findOne({ where: { id: studentId } });
    if (!student) {
      throw new NotFoundException('Không tìm thấy tài khoản sinh viên.');
    }

    let hoSo: HoSoSinhVien | null = null;
    if (hoSoId) {
      hoSo = await this.khoHoSoSinhVien.findOne({
        where: { id: hoSoId, nguoiDungId: studentId },
        relations: { truongHoc: true, khoaBoMon: true },
      });
    } else {
      hoSo = await this.khoHoSoSinhVien.findOne({
        where: { nguoiDungId: studentId, laMacDinh: true },
        relations: { truongHoc: true, khoaBoMon: true },
      });
    }

    let truongHocId = hoSo?.truongHocId ?? student.truongHocId ?? null;
    const khoaBoMonId = hoSo?.khoaBoMonId ?? student.khoaBoMonId ?? null;
    const maSinhVien = hoSo?.maSinhVien ?? student.studentCode ?? null;

    // Tự động suy luận & đồng bộ truongHocId cho các tài khoản SV cũ chỉ mới lưu school_name (text)
    if (!truongHocId && student.schoolName) {
      const tenTruong = student.schoolName.trim();
      const truongKhop = await this.khoTruongHoc
        .createQueryBuilder('t')
        .where('t.ten_truong = :ten OR t.ten_truong LIKE :likeTen', {
          ten: tenTruong,
          likeTen: `%${tenTruong}%`,
        })
        .getOne();
      if (truongKhop) {
        truongHocId = truongKhop.id;
        student.truongHocId = truongKhop.id;
        await this.userRepository.save(student);
      }
    }

    return {
      student,
      hoSo,
      truongHocId,
      khoaBoMonId,
      maSinhVien,
    };
  }

  /**
   * 5. SINH VIÊN: Lấy danh sách các lớp học phần đang mở theo đúng Trường & Khoa/Ngành của hồ sơ
   * - Chỉ hiển thị lớp thuộc đúng truong_hoc_id VÀ (đúng khoa_bo_mon_id HOẶC môn chung toàn trường khoa_bo_mon_id IS NULL)
   * - Ẩn hoàn toàn các lớp cũ chưa gán truong_hoc_id để tránh rò lớp khác trường/ngành
   */
  async getAvailableClasses(studentId: string, hoSoId?: string) {
    const { hoSo, truongHocId, khoaBoMonId } =
      await this.giaiQuyetHoSoSinhVien(studentId, hoSoId);

    if (!truongHocId) {
      return [];
    }

    const qb = this.classroomRepository
      .createQueryBuilder('cls')
      .leftJoinAndSelect('cls.lecturer', 'lecturer')
      .leftJoinAndSelect('cls.truongHoc', 'truongHoc')
      .leftJoinAndSelect('cls.khoaBoMon', 'khoaBoMon')
      .where('cls.truong_hoc_id = :truongId', { truongId: truongHocId })
      .orderBy('cls.created_at', 'DESC');

    if (khoaBoMonId) {
      qb.andWhere('(cls.khoa_bo_mon_id = :khoaId OR cls.khoa_bo_mon_id IS NULL)', {
        khoaId: khoaBoMonId,
      });
    }

    const classes = await qb.getMany();

    const myEnrolls = await this.enrollmentRepository.find({
      where: { studentId, status: EnrollmentStatus.ENROLLED },
    });
    const enrolledIds = new Set(myEnrolls.map((e) => e.classId));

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
      laMonChung: !cls.khoaBoMonId,
      cungKhoa: Boolean(khoaBoMonId && cls.khoaBoMonId === khoaBoMonId),
      hoSoId: hoSo?.id || null,
      totalSessions: cls.totalSessions,
      isEnrolled: enrolledIds.has(cls.id),
    }));

    mapped.sort((a, b) => Number(b.cungKhoa) - Number(a.cungKhoa));
    return mapped;
  }

  /**
   * 6. SINH VIÊN: Lấy danh sách các lớp đã đăng ký tham gia
   * - Nếu truyền hoSoId: chỉ trả về lớp thuộc đúng hồ sơ Văn bằng đó (không trộn lẫn Văn bằng chính và VB2)
   */
  async getMyEnrolledClasses(studentId: string, hoSoId?: string) {
    const enrolls = await this.enrollmentRepository.find({
      where: { studentId, status: EnrollmentStatus.ENROLLED },
      order: { enrolledAt: 'DESC' },
    });

    let targetHoSo: HoSoSinhVien | null = null;
    if (hoSoId) {
      targetHoSo = await this.khoHoSoSinhVien.findOne({
        where: { id: hoSoId, nguoiDungId: studentId },
      });
    }

    const result: any[] = [];
    for (const e of enrolls) {
      const cls = await this.classroomRepository.findOne({
        where: { id: e.classId },
        relations: { lecturer: true, truongHoc: true, khoaBoMon: true },
      });
      if (!cls) continue;

      if (targetHoSo) {
        if (e.hoSoSinhVienId) {
          if (e.hoSoSinhVienId !== targetHoSo.id) continue;
        } else {
          // Dữ liệu ghi danh cũ chưa có hoSoSinhVienId -> lọc theo Trường & Khoa của hồ sơ
          if (cls.truongHocId && cls.truongHocId !== targetHoSo.truongHocId) continue;
          if (
            targetHoSo.khoaBoMonId &&
            cls.khoaBoMonId &&
            cls.khoaBoMonId !== targetHoSo.khoaBoMonId
          ) {
            continue;
          }
        }
      }

      result.push({
        id: cls.id,
        code: cls.code,
        name: cls.name,
        roomCode: cls.roomCode,
        lecturerName: cls.lecturer?.fullName || 'Giảng viên',
        truongHocId: cls.truongHocId,
        tenTruong: cls.truongHoc?.tenTruong || null,
        khoaBoMonId: cls.khoaBoMonId,
        tenKhoa: cls.khoaBoMon?.tenKhoa || null,
        hoSoSinhVienId: e.hoSoSinhVienId,
        totalSessions: cls.totalSessions,
        enrolledAt: e.enrolledAt,
      });
    }
    return result;
  }

  /**
   * 7. SINH VIÊN: Đăng ký tham gia vào 1 lớp học theo đúng Hồ sơ (Văn bằng chính hoặc Song bằng/VB2)
   */
  async enrollClass(studentId: string, classId: string, hoSoId?: string) {
    const [cls, resolved] = await Promise.all([
      this.classroomRepository.findOne({ where: { id: classId } }),
      this.giaiQuyetHoSoSinhVien(studentId, hoSoId),
    ]);
    if (!cls) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }

    const { student, hoSo, truongHocId, khoaBoMonId, maSinhVien } = resolved;

    if (truongHocId && cls.truongHocId && truongHocId !== cls.truongHocId) {
      throw new BadRequestException(
        'Lớp học phần này thuộc trường khác với hồ sơ học tập đang chọn.',
      );
    }

    if (khoaBoMonId && cls.khoaBoMonId && khoaBoMonId !== cls.khoaBoMonId) {
      throw new BadRequestException(
        'Lớp học phần này không thuộc Khoa/Ngành của hồ sơ đang chọn. Vui lòng chuyển sang tab Song bằng / Văn bằng 2 tương ứng.',
      );
    }

    const existing = await this.enrollmentRepository.findOne({
      where: { studentId, classId },
    });
    if (existing) {
      if (!existing.hoSoSinhVienId && hoSo?.id) {
        existing.hoSoSinhVienId = hoSo.id;
        await this.enrollmentRepository.save(existing);
      }
      return { message: 'Bạn đã đăng ký lớp học này rồi.', classId };
    }

    const enrollment = this.enrollmentRepository.create({
      studentId,
      hoSoSinhVienId: hoSo?.id || null,
      studentCode: maSinhVien,
      fullName: student.fullName || null,
      phoneNumber: student.phoneNumber || null,
      classId,
      status: EnrollmentStatus.ENROLLED,
    });
    await this.enrollmentRepository.save(enrollment);

    return {
      message: `Đăng ký lớp "${cls.name}" thành công!`,
      classId: cls.id,
      hoSoSinhVienId: hoSo?.id || null,
    };
  }

  /**
   * 7.5. SINH VIÊN: Xem toàn bộ lịch sử điểm danh (Đúng giờ / Đi muộn / Vắng / Có phép) cho tab Chuyên cần
   */
  async getMyHistory(studentId: string) {
    const records = await this.recordRepository.find({
      where: { studentId },
      relations: {
        session: {
          classroom: true,
        },
      },
      order: { checkinTime: 'DESC' },
    });

    return records.map((r) => ({
      id: r.id,
      status: r.status,
      checkinTime: r.checkinTime,
      distanceMeters: Number(r.distanceMeters || 0),
      session: r.session
        ? {
          id: r.session.id,
          classId: r.session.classId,
          sessionNumber: r.session.sessionNumber,
          startTime: r.session.startTime,
          classroom: r.session.classroom
            ? {
              id: r.session.classroom.id,
              code: r.session.classroom.code,
              name: r.session.classroom.name,
            }
            : null,
        }
        : null,
    }));
  }

  /**
   * 8. GIẢNG VIÊN: Điểm danh tay dự phòng / Chuyển từ Vắng -> Đi muộn (hoạt động cả khi phiên đã tắt QR)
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
    let student = await this.userRepository.findOne({
      where: { studentCode: cleanCode },
    });
    if (!student) {
      const enroll = await this.enrollmentRepository.findOne({
        where: { classId: session.classId, studentCode: cleanCode },
        relations: { student: true },
      });
      student = enroll?.student || null;
    }
    if (!student) {
      throw new NotFoundException(
        `Không tìm thấy sinh viên đã liên kết Zalo với MSSV "${cleanCode}".`,
      );
    }

    const targetStatus =
      dto.status ||
      (session.status === SessionStatus.CLOSED
        ? AttendanceStatus.LATE
        : AttendanceStatus.PRESENT);

    const existing = await this.recordRepository.findOne({
      where: { sessionId: session.id, studentId: student.id },
    });

    let saved: AttendanceRecord;
    if (existing) {
      if (existing.status === AttendanceStatus.ABSENT || existing.status !== targetStatus) {
        existing.status = targetStatus;
        existing.checkinTime = new Date();
        saved = await this.recordRepository.save(existing);
      } else {
        throw new ConflictException(
          `Sinh viên ${cleanCode} đã được ghi nhận ${existing.status} trong buổi này.`,
        );
      }
    } else {
      const record = this.recordRepository.create({
        sessionId: session.id,
        studentId: student.id,
        checkinTime: new Date(),
        clientLat: Number(session.sessionLat),
        clientLong: Number(session.sessionLong),
        distanceMeters: 0,
        status: targetStatus,
      });
      saved = await this.recordRepository.save(record);
    }

    this.attendanceGateway.notifyStudentCheckin(session.id, {
      studentId: student.id,
      studentCode: cleanCode,
      fullName: student.fullName,
      checkinTime: saved.checkinTime,
      distanceMeters: 0,
      status: saved.status,
    });

    return {
      message:
        saved.status === AttendanceStatus.LATE
          ? `Đã ghi nhận điểm danh muộn cho SV ${student.fullName} (${cleanCode}).`
          : `Đã điểm danh tay thành công cho SV ${student.fullName} (${cleanCode}).`,
      record: {
        studentId: student.id,
        studentCode: cleanCode,
        fullName: student.fullName,
        checkinTime: saved.checkinTime,
        distanceMeters: 0,
        status: saved.status,
      },
    };
  }
}
