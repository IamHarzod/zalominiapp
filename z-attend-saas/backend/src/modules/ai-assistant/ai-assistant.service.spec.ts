import { ConfigService } from '@nestjs/config';
import { AiAssistantService } from './ai-assistant.service';
import { RiskLevel } from '../../entities';

describe('AiAssistantService (Lab 4 Risk Score)', () => {
  const mockConfig = {
    get: (_key: string, defaultVal?: string) => defaultVal || '',
  } as unknown as ConfigService;

  const service = new AiAssistantService(
    mockConfig,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
  );

  it('trả về SAFE (score = 0) khi giấy tờ hợp lệ, khớp tên, khớp ngày và vắng thấp', () => {
    const res = service.calculateLeaveRiskScore({
      studentName: 'Nguyễn Văn A',
      currentAbsenceRate: 0.05,
      extractedData: {
        isValidDocument: true,
        facilityName: 'BV Quận 1',
        patientName: 'Nguyễn Văn A',
        doctorName: 'BS. Minh',
        extractedDate: '2026-12-07',
        isDateMatched: true,
        diagnosis: 'Sốt siêu vi',
        recommendedLeaveDays: 2,
        confidenceScore: 0.95,
        summaryForTeacher: 'Hợp lệ',
        suspiciousReason: '',
      },
    });

    expect(res.score).toBe(0);
    expect(res.level).toBe(RiskLevel.SAFE);
  });

  it('cảnh báo CRITICAL khi lệch tên bệnh nhân, lệch ngày và tỷ lệ vắng >= 20%', () => {
    const res = service.calculateLeaveRiskScore({
      studentName: 'Nguyễn Văn A',
      currentAbsenceRate: 0.25,
      extractedData: {
        isValidDocument: true,
        facilityName: 'BV Quận 1',
        patientName: 'Trần Văn Khác',
        doctorName: 'BS. Minh',
        extractedDate: '2026-11-01',
        isDateMatched: false,
        diagnosis: 'Cảm cúm',
        recommendedLeaveDays: 1,
        confidenceScore: 0.85,
        summaryForTeacher: 'Lệch thông tin',
        suspiciousReason: 'Sai tên và ngày khám',
      },
    });

    expect(res.score).toBe(1);
    expect(res.level).toBe(RiskLevel.CRITICAL);
    expect(res.reasons.length).toBeGreaterThanOrEqual(3);
  });
});
