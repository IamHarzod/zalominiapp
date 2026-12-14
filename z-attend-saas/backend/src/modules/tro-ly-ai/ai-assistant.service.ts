import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import {
  Classroom,
  ClassEnrollment,
  RiskLevel,
  AttendanceSession,
  AttendanceRecord,
  AttendanceStatus,
} from '../../entities';

export interface MedicalCertificateAnalysis {
  isValidDocument: boolean;
  facilityName: string;
  patientName: string;
  doctorName: string;
  extractedDate: string;
  isDateMatched: boolean;
  diagnosis: string;
  recommendedLeaveDays: number;
  confidenceScore: number;
  summaryForTeacher: string;
  suspiciousReason: string;
}

@Injectable()
export class AiAssistantService {
  private readonly logger = new Logger(AiAssistantService.name);
  private readonly ai: GoogleGenAI | null = null;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Classroom)
    private readonly classroomRepository: Repository<Classroom>,
    @InjectRepository(ClassEnrollment)
    private readonly enrollmentRepository: Repository<ClassEnrollment>,
    @InjectRepository(AttendanceSession)
    private readonly sessionRepository: Repository<AttendanceSession>,
    @InjectRepository(AttendanceRecord)
    private readonly recordRepository: Repository<AttendanceRecord>,
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY', '');
    if (apiKey && !apiKey.startsWith('your_')) {
      this.ai = new GoogleGenAI({ apiKey });
      this.logger.log('🤖 Đã kích hoạt Google Gemini 2.5 Flash.');
    } else {
      this.logger.warn(
        '⚠️ Chưa cấu hình GEMINI_API_KEY thật. AI Assistant chạy ở chế độ Mock Fallback.',
      );
    }
  }

  /**
   * 1. Gemini 2.5 Flash Vision: Đọc ảnh giấy khám bệnh / toa thuốc theo JSON Schema
   */
  async analyzeMedicalCertificate(params: {
    imageBase64: string;
    mimeType?: string;
    targetDate: string;
    reason: string;
    studentName?: string;
  }): Promise<MedicalCertificateAnalysis> {
      // 1. Không có ảnh minh chứng thật -> Độ tin cậy = 0%, đánh dấu KHÔNG hợp lệ
      const rawBase64 = (params.imageBase64 || '')
        .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '')
        .trim();

      if (!rawBase64 || rawBase64.length < 50) {
        this.logger.warn('Đơn xin nghỉ không có ảnh minh chứng đính kèm -> confidenceScore = 0.');
        return {
          isValidDocument: false,
          facilityName: 'Không có ảnh minh chứng',
          patientName: 'Không xác định',
          doctorName: 'Không xác định',
          extractedDate: '',
          isDateMatched: false,
          diagnosis: 'Sinh viên chưa tải lên ảnh giấy khám bệnh / minh chứng',
          recommendedLeaveDays: 0,
          confidenceScore: 0,
          summaryForTeacher:
            'Đơn xin nghỉ KHÔNG có ảnh minh chứng đính kèm. Giảng viên cần yêu cầu sinh viên bổ sung trước khi duyệt.',
          suspiciousReason: 'Thiếu ảnh minh chứng y tế/xin nghỉ.',
        };
      }

      // 2. Có ảnh thật nhưng server chưa cấu hình GEMINI_API_KEY
      if (!this.ai) {
        this.logger.warn('[AI FALLBACK] Có ảnh nhưng chưa cấu hình GEMINI_API_KEY -> yêu cầu giảng viên duyệt thủ công.');
        return {
          isValidDocument: false,
          facilityName: 'Chưa cấu hình AI Gemini',
          patientName: params.studentName || 'Cần kiểm tra trên ảnh',
          doctorName: 'Cần kiểm tra trên ảnh',
          extractedDate: params.targetDate,
          isDateMatched: false,
          diagnosis: 'Chưa thể tự động đọc ảnh (thiếu GEMINI_API_KEY)',
          recommendedLeaveDays: 1,
          confidenceScore: 0.45,
          summaryForTeacher:
            'Đã nhận ảnh minh chứng nhưng máy chủ chưa kích hoạt Gemini Vision. Vui lòng xem trực tiếp ảnh bên trái.',
          suspiciousReason: 'Chưa được AI xác thực tự động.',
        };
      }

      try {
        const responseSchema: Schema = {
          type: Type.OBJECT,
          properties: {
            isValidDocument: {
              type: Type.BOOLEAN,
              description: 'Ảnh có phải giấy khám bệnh, toa thuốc hoặc giấy xác nhận y tế hợp lệ không',
            },
            facilityName: {
              type: Type.STRING,
              description: 'Tên bệnh viện, phòng khám hoặc cơ sở y tế',
            },
            patientName: {
              type: Type.STRING,
              description: 'Họ tên bệnh nhân ghi trên giấy',
            },
            doctorName: {
              type: Type.STRING,
              description: 'Họ tên bác sĩ khám/ký tên',
            },
            extractedDate: {
              type: Type.STRING,
              description: 'Ngày khám đọc được trên giấy (YYYY-MM-DD)',
            },
            isDateMatched: {
              type: Type.BOOLEAN,
              description: 'Ngày khám trên giấy có khớp với ngày xin nghỉ không',
            },
            diagnosis: {
              type: Type.STRING,
              description: 'Chẩn đoán bệnh lý',
            },
            recommendedLeaveDays: {
              type: Type.INTEGER,
              description: 'Số ngày bác sĩ đề nghị nghỉ ngơi (mặc định 1)',
            },
            confidenceScore: {
              type: Type.NUMBER,
              description: 'Độ tin cậy giấy tờ từ 0.0 đến 1.0 (dựa trên con dấu, chữ ký, độ rõ nét)',
            },
            summaryForTeacher: {
              type: Type.STRING,
              description: 'Tóm tắt ngắn gọn 1 câu cho giảng viên duyệt nhanh',
            },
            suspiciousReason: {
              type: Type.STRING,
              description: 'Lý do nghi vấn nếu ảnh mờ, lệch ngày, hoặc có dấu hiệu chỉnh sửa',
            },
          },
          required: [
            'isValidDocument',
            'facilityName',
            'patientName',
            'doctorName',
            'extractedDate',
            'isDateMatched',
            'diagnosis',
            'recommendedLeaveDays',
            'confidenceScore',
            'summaryForTeacher',
            'suspiciousReason',
          ],
        };

        const cleanBase64 = params.imageBase64.replace(/^data:image\/\w+;base64,/, '');

        const response = await this.ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Sinh viên ${params.studentName || ''} xin nghỉ ngày ${params.targetDate} với lý do: "${params.reason}". Hãy đọc ảnh giấy khám bệnh đính kèm và trích xuất đúng JSON Schema. Nếu không phải giấy y tế hợp lệ, đặt isValidDocument = false và confidenceScore < 0.3.`,
                },
                {
                  inlineData: {
                    mimeType: params.mimeType || 'image/jpeg',
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });

        return JSON.parse(response.text || '{}') as MedicalCertificateAnalysis;
      } catch (error: any) {
        this.logger.error(`Lỗi gọi Gemini Vision API: ${error?.message || error}`);
        return {
          isValidDocument: false,
          facilityName: 'Không xác định',
          patientName: 'Không xác định',
          doctorName: 'Không xác định',
          extractedDate: '',
          isDateMatched: false,
          diagnosis: 'Cần giảng viên kiểm tra thủ công ảnh đính kèm',
          recommendedLeaveDays: 1,
          confidenceScore: 0.3,
          summaryForTeacher: 'AI gặp lỗi khi đọc ảnh, cần giảng viên xem trực tiếp.',
          suspiciousReason: 'Không thể trích xuất dữ liệu từ ảnh.',
        };
      }
    }

    /**
     * 2. Thuật toán tính điểm rủi ro đơn nghỉ phép (ai_risk_score: 0.0 -> 1.0)
     */
    calculateLeaveRiskScore(params: {
      studentName: string;
      extractedData: MedicalCertificateAnalysis;
      currentAbsenceRate: number; // VD: 0.2 = 20%
    }): { score: number; level: RiskLevel; reasons: string[] } {
      let risk = 0.0;
      const reasons: string[] = [];

      // 1. Tỷ lệ vắng hiện tại (Ngưỡng cấm thi 20%)
      if (params.currentAbsenceRate >= 0.2) {
        risk += 0.4;
        reasons.push(
          `Tỷ lệ vắng (${Math.round(params.currentAbsenceRate * 100)}%) đã chạm/vượt ngưỡng cấm thi 20%`,
        );
      } else if (params.currentAbsenceRate >= 0.13) {
        risk += 0.2;
        reasons.push(
          `Tỷ lệ vắng (${Math.round(params.currentAbsenceRate * 100)}%) đang tiệm cận ngưỡng cảnh báo`,
        );
      }

      // 2. Đối chiếu tên bệnh nhân trên giấy với họ tên sinh viên
      const normStudent = params.studentName.toLowerCase().trim();
      const normPatient = (params.extractedData.patientName || '').toLowerCase().trim();
      if (
        normPatient &&
        normPatient !== 'không xác định' &&
        !normPatient.includes(normStudent) &&
        !normStudent.includes(normPatient)
      ) {
        risk += 0.35;
        reasons.push(
          `Tên trên giấy ("${params.extractedData.patientName}") không khớp sinh viên ("${params.studentName}")`,
        );
      }

      // 3. Kiểm tra khớp ngày nghỉ
      if (!params.extractedData.isDateMatched) {
        risk += 0.25;
        reasons.push('Ngày trên giấy khám bệnh không trùng khớp với ngày xin nghỉ');
      }

      // 4. Kiểm tra độ tin cậy tài liệu từ Gemini
        if (!params.extractedData.isValidDocument && (params.extractedData.confidenceScore || 0) === 0) {
          risk += 0.6;
          reasons.push('Không có ảnh minh chứng đính kèm (độ tin cậy 0%)');
        } else if (!params.extractedData.isValidDocument || params.extractedData.confidenceScore < 0.6) {
          risk += 0.3;
          reasons.push(
            `Độ tin cậy giấy tờ thấp (${Math.round((params.extractedData.confidenceScore || 0) * 100)}%)`,
          );
        }

        const score = Math.min(1.0, Math.round(risk * 100) / 100);
        let level = RiskLevel.SAFE;
        if (score >= 0.6) level = RiskLevel.CRITICAL;
        else if (score >= 0.3) level = RiskLevel.WARNING;

        if (reasons.length === 0) {
          reasons.push('Giấy tờ minh chứng hợp lệ, trùng khớp thông tin và tỷ lệ chuyên cần tốt.');
        }

        return { score, level, reasons };
      }

  /**
   * 3. AI Dự báo nguy cơ cấm thi cho toàn bộ lớp học (`POST /api/v1/ai/evaluate-class-risk/:classId`)
   */
  async evaluateClassRisk(classId: string) {
        const classroom = await this.classroomRepository.findOne({ where: { id: classId } });
        if (!classroom) {
          throw new NotFoundException('Không tìm thấy lớp học phần.');
        }

        const enrollments = await this.enrollmentRepository.find({
          where: { classId },
          relations: { student: true },
        });

        const sessions = await this.sessionRepository.find({
          where: { classId },
          order: { sessionNumber: 'ASC' },
        });

        const maxAllowedAbsences = Math.max(1, Math.floor((classroom.totalSessions || 15) * 0.2));
        const sessionIds = sessions.map((s) => s.id);
        const allClassRecords =
          sessionIds.length > 0
            ? await this.recordRepository.find({ where: { sessionId: In(sessionIds) } })
            : [];

        const recordsByStudent = new Map<string, Map<string, AttendanceRecord>>();
        for (const rec of allClassRecords) {
          if (!recordsByStudent.has(rec.studentId)) {
            recordsByStudent.set(rec.studentId, new Map());
          }
          recordsByStudent.get(rec.studentId)!.set(rec.sessionId, rec);
        }

        const results: any[] = [];

        for (const enroll of enrollments) {
          const maSvHienThi = enroll.student?.studentCode || enroll.studentCode || '';
          const hoTenHienThi = enroll.student?.fullName || enroll.fullName || `Sinh viên ${maSvHienThi}`;
          const recordMap = enroll.studentId
            ? (recordsByStudent.get(enroll.studentId) ?? new Map())
            : new Map();
          let absentCount = 0;
          let lateCount = 0;
          let currentStreak = 0;
          let maxStreak = 0;

          for (const s of sessions) {
            const rec = recordMap.get(s.id);
            if (!rec || rec.status === AttendanceStatus.ABSENT) {
              absentCount++;
              currentStreak++;
              maxStreak = Math.max(maxStreak, currentStreak);
            } else {
              currentStreak = 0;
              if (rec.status === AttendanceStatus.LATE) {
                lateCount++;
              }
            }
          }

          // Tính điểm rủi ro 0 - 100
          const absenceScore = Math.min(70, Math.round((absentCount / maxAllowedAbsences) * 70));
          const streakScore = maxStreak >= 2 ? 20 : 0;
          const lateScore = Math.min(10, lateCount * 3);
          const aiRiskScore = Math.min(100, absenceScore + streakScore + lateScore);

          let riskLevel = RiskLevel.SAFE;
          if (aiRiskScore >= 75) riskLevel = RiskLevel.CRITICAL;
          else if (aiRiskScore >= 40) riskLevel = RiskLevel.WARNING;

          let aiRiskReason = `Vắng ${absentCount}/${maxAllowedAbsences} buổi cho phép, đi muộn ${lateCount} lần.`;
          let aiDraftedMessage: string | null = null;

          if (riskLevel === RiskLevel.WARNING || riskLevel === RiskLevel.CRITICAL) {
            const zns = await this.generateWarningMessage({
              studentName: hoTenHienThi,
              studentCode: maSvHienThi,
              className: classroom.name,
              absentCount,
              maxAllowedAbsences,
              lateCount,
              maxStreak,
              riskLevel,
            });
            aiRiskReason = zns.reason;
            aiDraftedMessage = zns.message;
          }

          enroll.aiRiskScore = aiRiskScore;
          enroll.aiRiskLevel = riskLevel;
          enroll.aiRiskReason = aiRiskReason;
          enroll.aiDraftedMessage = aiDraftedMessage;

          results.push({
            studentId: enroll.studentId,
            studentCode: maSvHienThi,
            fullName: hoTenHienThi,
            absentCount,
            lateCount,
            aiRiskScore,
            aiRiskLevel: riskLevel,
            aiRiskReason,
            aiDraftedMessage,
          });
        }

        if (enrollments.length > 0) {
          await this.enrollmentRepository.save(enrollments);
        }

        return {
          classId,
          className: classroom.name,
          maxAllowedAbsences,
          totalEvaluated: results.length,
          results: results.sort((a, b) => b.aiRiskScore - a.aiRiskScore),
        };
      }

  private async generateWarningMessage(info: {
        studentName: string;
        studentCode: string;
        className: string;
        absentCount: number;
        maxAllowedAbsences: number;
        lateCount: number;
        maxStreak: number;
        riskLevel: RiskLevel;
      }): Promise<{ reason: string; message: string }> {
    const fallbackReason = `Đã vắng ${info.absentCount}/${info.maxAllowedAbsences} buổi (nghỉ liên tiếp ${info.maxStreak} buổi, đi muộn ${info.lateCount} lần).`;
    const fallbackMessage = `Chào ${info.studentName} (${info.studentCode}), bạn đã vắng ${info.absentCount}/${info.maxAllowedAbsences} buổi môn ${info.className}. Vui lòng đi học đầy đủ để tránh bị cấm thi!`;

    if (!this.ai) {
      return { reason: fallbackReason, message: fallbackMessage };
    }

    try {
      const schema: Schema = {
        type: Type.OBJECT,
        properties: {
          reason: { type: Type.STRING },
          message: { type: Type.STRING },
        },
        required: ['reason', 'message'],
      };

      const resp = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Sinh viên ${info.studentName} (MSSV ${info.studentCode}) học môn ${info.className}: vắng ${info.absentCount}/${info.maxAllowedAbsences} buổi, nghỉ liên tiếp ${info.maxStreak} buổi, đi muộn ${info.lateCount} lần (${info.riskLevel}). Hãy viết 1 nhận xét ngắn và 1 tin nhắn Zalo ZNS nhắc nhở lịch sự.`,
        config: { responseMimeType: 'application/json', responseSchema: schema },
      });

      return JSON.parse(resp.text || '{}');
    } catch {
      return { reason: fallbackReason, message: fallbackMessage };
    }
  }
}
