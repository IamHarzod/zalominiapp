import 'multer';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  LeaveRequest,
  LeaveStatus,
  Classroom,
  AttendanceRecord,
  AttendanceStatus,
  User,
  UserRole,
} from '../../entities';
import { AiAssistantService } from '../ai-assistant/ai-assistant.service';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';

@Injectable()
export class LeaveRequestsService {
  private readonly logger = new Logger(LeaveRequestsService.name);

  constructor(
    @InjectRepository(LeaveRequest)
    private readonly leaveRepository: Repository<LeaveRequest>,
    @InjectRepository(Classroom)
    private readonly classroomRepository: Repository<Classroom>,
    @InjectRepository(AttendanceRecord)
    private readonly recordRepository: Repository<AttendanceRecord>,
    private readonly aiService: AiAssistantService,
  ) {}

  async createLeaveRequest(
    student: User,
    dto: CreateLeaveRequestDto,
    file?: Express.Multer.File,
  ) {
    const targetDate = dto.targetDate || dto.leave_date;
    const reason = (dto.reason || dto.reason_text || '').trim();

    if (!targetDate || !reason) {
      throw new BadRequestException('Vui lòng cung cấp ngày xin nghỉ và lý do.');
    }

    const classroom = await this.classroomRepository.findOne({
      where: { id: dto.classId },
    });
    if (!classroom) {
      throw new NotFoundException('Không tìm thấy lớp học phần.');
    }

    // 1. Tính tỷ lệ vắng hiện tại của sinh viên trong lớp
    const absentCount = await this.recordRepository.count({
      where: {
        studentId: student.id,
        status: AttendanceStatus.ABSENT,
        session: { classId: dto.classId },
      },
    });
    const currentAbsenceRate = absentCount / (classroom.totalSessions || 15);

    // 2. Chuẩn bị ảnh minh chứng (Multer file hoặc Base64)
    let imageBase64 = dto.imageBase64 || '';
    let mimeType = 'image/jpeg';
    if (file) {
      imageBase64 = file.buffer.toString('base64');
      mimeType = file.mimetype || 'image/jpeg';
    }

    // 3. Gọi Gemini 2.5 Flash đọc giấy khám bệnh theo JSON Schema
    const extractedData = await this.aiService.analyzeMedicalCertificate({
      imageBase64,
      mimeType,
      targetDate,
      reason,
      studentName: student.fullName,
    });

    // 4. Tính ai_risk_score cảnh báo sớm
    const risk = this.aiService.calculateLeaveRiskScore({
      studentName: student.fullName,
      extractedData,
      currentAbsenceRate,
    });

    const evidenceImageUrl = imageBase64
      ? imageBase64.startsWith('data:')
        ? imageBase64
        : `data:${mimeType};base64,${imageBase64}`
      : dto.evidenceImageUrl ||
        'https://placehold.co/600x400/e2e8f0/1e293b?text=Giay+Kham+Benh';

    // 5. Lưu đơn vào DB
    const leaveRequest = this.leaveRepository.create({
      studentId: student.id,
      classId: dto.classId,
      targetDate,
      reason,
      evidenceImageUrl,
      aiExtractedData: {
        ...extractedData,
        riskLevel: risk.level,
        riskReasons: risk.reasons,
      },
      aiRiskScore: risk.score,
      status: LeaveStatus.PENDING,
    });

    const saved = await this.leaveRepository.save(leaveRequest);
    this.logger.log(
      `Đã tạo đơn xin nghỉ ${saved.id} | SV: ${student.studentCode} | Risk Score: ${saved.aiRiskScore}`,
    );

    return saved;
  }

  async findAll(user: User, classId?: string) {
    const qb = this.leaveRepository
      .createQueryBuilder('lr')
      .leftJoinAndSelect('lr.student', 'student')
      .leftJoinAndSelect('lr.classroom', 'classroom')
      .orderBy('lr.createdAt', 'DESC');

    if (user.role === UserRole.STUDENT) {
      qb.where('lr.studentId = :studentId', { studentId: user.id });
    } else if (user.role === UserRole.LECTURER) {
      qb.where('classroom.lecturerId = :lecturerId', { lecturerId: user.id });
    }

    if (classId) {
      qb.andWhere('lr.classId = :classId', { classId });
    }

    return qb.getMany();
  }

  async reviewLeaveRequest(
    lecturer: User,
    id: string,
    status: LeaveStatus.APPROVED | LeaveStatus.REJECTED,
  ) {
    const request = await this.leaveRepository.findOne({
      where: { id },
      relations: { classroom: true },
    });

    if (!request) {
      throw new NotFoundException('Không tìm thấy đơn xin nghỉ phép.');
    }

    if (
      lecturer.role === UserRole.LECTURER &&
      request.classroom.lecturerId !== lecturer.id
    ) {
      throw new ForbiddenException('Bạn không có quyền duyệt đơn lớp học này.');
    }

    request.status = status;
    request.reviewerId = lecturer.id;
    return this.leaveRepository.save(request);
  }
}
