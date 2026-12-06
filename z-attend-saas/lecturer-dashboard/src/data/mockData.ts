export const MOCK_LECTURER = {
  id: 'demo-lecturer-1',
  fullName: 'TS. Nguyễn Văn Giảng',
  department: 'Khoa Công nghệ Phần mềm',
};

export const MOCK_CLASSROOMS = [
  {
    id: 'cls-it001',
    code: 'IT001_K15',
    name: 'Phát triển Ứng dụng Di động (Zalo Mini App)',
    roomCode: 'Phòng B2.04',
    defaultLat: 10.7769,
    defaultLong: 106.7009,
    allowedRadius: 50,
    totalSessions: 15,
    enrollments: Array.from({ length: 42 }),
  },
  {
    id: 'cls-se104',
    code: 'SE104_N2',
    name: 'Nhập môn Công nghệ Phần mềm',
    roomCode: 'Phòng A102',
    defaultLat: 10.7772,
    defaultLong: 106.7014,
    allowedRadius: 50,
    totalSessions: 15,
    enrollments: Array.from({ length: 58 }),
  },
  {
    id: 'cls-cs214',
    code: 'CS214_K16',
    name: 'Trí tuệ Nhân tạo Ứng dụng',
    roomCode: 'Phòng C3.01',
    defaultLat: 10.7765,
    defaultLong: 106.7002,
    allowedRadius: 40,
    totalSessions: 15,
    enrollments: Array.from({ length: 36 }),
  },
];

export const MOCK_INITIAL_ATTENDEES = [
  {
    studentId: 'sv-1',
    studentCode: '2311061023',
    fullName: 'Đặng Lê Việt Hoàng',
    checkinTime: new Date(Date.now() - 120000).toISOString(),
    distanceMeters: 8.4,
  },
  {
    studentId: 'sv-2',
    studentCode: '2311060812',
    fullName: 'Nguyễn Minh Khôi',
    checkinTime: new Date(Date.now() - 85000).toISOString(),
    distanceMeters: 14.2,
  },
  {
    studentId: 'sv-3',
    studentCode: '2311060445',
    fullName: 'Trần Ngọc Bảo Trâm',
    checkinTime: new Date(Date.now() - 42000).toISOString(),
    distanceMeters: 11.7,
  },
];

export const MOCK_RISK_RESULTS = [
  {
    studentId: 'sv-10',
    studentCode: '2311060991',
    fullName: 'Lê Quốc Bảo',
    absentCount: 3,
    lateCount: 2,
    aiRiskScore: 92,
    aiRiskLevel: 'CRITICAL',
    aiRiskReason: 'Đã vắng 3/3 buổi cho phép (nghỉ 2 buổi liên tiếp, đi muộn 2 lần).',
    aiDraftedMessage:
      'Chào Lê Quốc Bảo (2311060991), bạn đã vắng 3/3 buổi môn Phát triển Ứng dụng Di động. Vui lòng liên hệ giảng viên ngay để tránh bị cấm thi.',
  },
  {
    studentId: 'sv-11',
    studentCode: '2311060512',
    fullName: 'Phạm Thị Thảo Vy',
    absentCount: 2,
    lateCount: 1,
    aiRiskScore: 58,
    aiRiskLevel: 'WARNING',
    aiRiskReason: 'Đã vắng 2/3 buổi cho phép, đi muộn 1 lần.',
    aiDraftedMessage:
      'Chào Phạm Thị Thảo Vy (2311060512), bạn hiện đã vắng 2/3 buổi môn học. Hãy đi học đầy đủ các buổi còn lại nhé.',
  },
  {
    studentId: 'sv-1',
    studentCode: '2311061023',
    fullName: 'Đặng Lê Việt Hoàng',
    absentCount: 0,
    lateCount: 0,
    aiRiskScore: 0,
    aiRiskLevel: 'SAFE',
    aiRiskReason: 'Chuyên cần đầy đủ 100%.',
    aiDraftedMessage: null,
  },
];

export const MOCK_LEAVE_REQUESTS = [
  {
    id: 'lr-mock-1',
    targetDate: '2026-12-07',
    reason: 'Em bị sốt siêu vi, bác sĩ yêu cầu nghỉ ngơi theo dõi 2 ngày.',
    evidenceImageUrl:
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23f1f5f9"/><rect x="40" y="30" width="520" height="340" rx="12" fill="%23ffffff" stroke="%23cbd5e1" stroke-width="2"/><text x="300" y="85" font-family="sans-serif" font-size="20" font-weight="bold" fill="%230f172a" text-anchor="middle">GIẤY XÁC NHẬN KHÁM BỆNH</text><text x="300" y="115" font-family="sans-serif" font-size="14" fill="%23475569" text-anchor="middle">Bệnh viện Đa khoa Quận 1 - TP.HCM</text><line x1="80" y1="135" x2="520" y2="135" stroke="%23e2e8f0" stroke-width="2"/><text x="80" y="175" font-family="sans-serif" font-size="14" fill="%23334155">Bệnh nhân: Đặng Lê Việt Hoàng</text><text x="80" y="205" font-family="sans-serif" font-size="14" fill="%23334155">Ngày khám: 07/12/2026</text><text x="80" y="235" font-family="sans-serif" font-size="14" fill="%23334155">Chẩn đoán: Viêm họng cấp / Sốt siêu vi</text><text x="80" y="265" font-family="sans-serif" font-size="14" fill="%23334155">Chỉ định nghỉ: 02 ngày</text><circle cx="440" cy="300" r="36" fill="none" stroke="%23dc2626" stroke-width="2" opacity="0.65"/><text x="440" y="304" font-family="sans-serif" font-size="11" font-weight="bold" fill="%23dc2626" text-anchor="middle">ĐÃ XÁC NHẬN</text></svg>',
    aiRiskScore: 0.08,
    status: 'PENDING',
    classroom: { code: 'IT001_K15', name: 'Phát triển Ứng dụng Di động (Zalo Mini App)' },
    student: { fullName: 'Đặng Lê Việt Hoàng', studentCode: '2311061023' },
    aiExtractedData: {
      facilityName: 'Bệnh viện Đa khoa Quận 1',
      patientName: 'Đặng Lê Việt Hoàng',
      doctorName: 'BS. Trần Minh Khoa',
      diagnosis: 'Viêm họng cấp / Sốt siêu vi',
      confidenceScore: 0.95,
      summaryForTeacher:
        'Giấy khám bệnh có dấu đỏ rõ nét, khớp họ tên sinh viên và trùng ngày xin nghỉ 2026-12-07.',
    },
  },
  {
    id: 'lr-mock-2',
    targetDate: '2026-12-07',
    reason: 'Em đi khám răng định kỳ buổi sáng.',
    evidenceImageUrl:
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23fef2f2"/><rect x="40" y="30" width="520" height="340" rx="12" fill="%23ffffff" stroke="%23fecaca" stroke-width="2"/><text x="300" y="85" font-family="sans-serif" font-size="20" font-weight="bold" fill="%230f172a" text-anchor="middle">PHIẾU HẸN KHÁM</text><text x="300" y="115" font-family="sans-serif" font-size="14" fill="%23475569" text-anchor="middle">Phòng khám Nha khoa</text><line x1="80" y1="135" x2="520" y2="135" stroke="%23e2e8f0" stroke-width="2"/><text x="80" y="180" font-family="sans-serif" font-size="14" fill="%23334155">Bệnh nhân: Lê Quốc Bảo</text><text x="80" y="210" font-family="sans-serif" font-size="14" fill="%23dc2626">Ngày khám: 18/11/2026 (Lệch ngày)</text><text x="80" y="240" font-family="sans-serif" font-size="14" fill="%23334155">Chẩn đoán: Kiểm tra định kỳ</text></svg>',
    aiRiskScore: 0.72,
    status: 'PENDING',
    classroom: { code: 'SE104_N2', name: 'Nhập môn Công nghệ Phần mềm' },
    student: { fullName: 'Lê Quốc Bảo', studentCode: '2311060991' },
    aiExtractedData: {
      facilityName: 'Phòng khám Nha khoa',
      patientName: 'Lê Quốc Bảo',
      doctorName: 'Không rõ',
      diagnosis: 'Kiểm tra định kỳ',
      confidenceScore: 0.54,
      summaryForTeacher:
        'Cảnh báo lệch ngày khám (18/11/2026 so với ngày xin nghỉ 07/12/2026) và sinh viên đang ở mức vắng cao.',
    },
  },
];
