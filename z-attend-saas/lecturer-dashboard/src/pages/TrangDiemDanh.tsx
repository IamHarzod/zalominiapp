import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { io, Socket } from 'socket.io-client';
import {
  Play,
  Square,
  Download,
  Upload,
  MapPin,
  UserPlus,
  Check,
  Clock,
  CalendarDays,
  RotateCcw,
} from 'lucide-react';
import apiClient, { SOCKET_URL } from '../services/api';
import { MOCK_CLASSROOMS, MOCK_INITIAL_ATTENDEES } from '../data/mockData';

interface Attendee {
  studentId: string;
  studentCode: string;
  fullName: string;
  checkinTime: string;
  distanceMeters: number;
  status?: string;
}

interface RosterStudent {
  studentId: string;
  studentCode: string;
  fullName: string;
  phoneNumber?: string;
}

interface TrangDiemDanhProps {
  isMockMode: boolean;
  truongLocId?: string;
  isVisible?: boolean;
}

function formatMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TrangDiemDanh: React.FC<TrangDiemDanhProps> = ({
  isMockMode,
  truongLocId = '',
  isVisible = true,
}) => {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [danhSachCoSo, setDanhSachCoSo] = useState<any[]>([]);
  const [lichHomNay, setLichHomNay] = useState<{
    ngayHomNay: string;
    thuTrongTuan: number;
    lichCoDinh: any[];
    lichHocBu: any[];
  } | null>(null);

  const [coSoDangChon, setCoSoDangChon] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [sessionNumber, setSessionNumber] = useState(1);
  const [allowedRadius, setAllowedRadius] = useState(50);
  const [lateThresholdMinutes, setLateThresholdMinutes] = useState(15);
  const [manualStudentCode, setManualStudentCode] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  const [activeSession, setActiveSession] = useState<any>(null);
  const [sessionClosed, setSessionClosed] = useState(false);
  const [closeReason, setCloseReason] = useState<'MANUAL' | 'AUTO_EXPIRED' | null>(null);
  const [remainingSessionSec, setRemainingSessionSec] = useState(0);

  const [qrToken, setQrToken] = useState('');
  const [countdown, setCountdown] = useState(10);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [gpsSource, setGpsSource] = useState<'LIVE' | 'DEFAULT' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadClassrooms = async (keepSelection = false) => {
    if (isMockMode) {
      setClassrooms(MOCK_CLASSROOMS);
      if (!keepSelection) setSelectedClassId(MOCK_CLASSROOMS[0].id);
      return;
    }

    try {
      const [res, resCoSo, resLich] = await Promise.all([
        apiClient.get('/classrooms'),
        apiClient.get('/co-so-day-hoc').catch(() => ({ data: { data: [] } })),
        apiClient.get('/lich-day/hom-nay').catch(() => ({ data: { data: null } })),
      ]);
      setDanhSachCoSo(resCoSo.data.data || []);
      setLichHomNay(resLich.data.data || null);
      const list = res.data.data || [];
      if (list.length > 0) {
        setClassrooms(list);
        if (!keepSelection) {
          setSelectedClassId((prev) => prev || list[0].id);
        }
      } else {
        setClassrooms(MOCK_CLASSROOMS);
        if (!keepSelection) setSelectedClassId(MOCK_CLASSROOMS[0].id);
      }
    } catch {
      setClassrooms(MOCK_CLASSROOMS);
      if (!keepSelection) setSelectedClassId(MOCK_CLASSROOMS[0].id);
    }
  };

  useEffect(() => {
    loadClassrooms(false);
  }, [isMockMode]);

  // Tự động khôi phục phiên điểm danh đang mở trên Backend (chống mất phiên khi F5 / tải lại trang)
  useEffect(() => {
    if (isMockMode) return;
    let cancelled = false;
    apiClient
      .get('/attendance/sessions/active')
      .then((res) => {
        if (cancelled) return;
        const activeData = res.data?.data;
        if (!activeData?.session) return;
        const s = activeData.session;
        setSelectedClassId(s.classId);
        if (s.coSoId) setCoSoDangChon(s.coSoId);
        if (s.sessionNumber) setSessionNumber(Number(s.sessionNumber));
        if (s.allowedRadius) setAllowedRadius(Number(s.allowedRadius));
        if (s.lateThresholdMinutes) {
          setLateThresholdMinutes(Number(s.lateThresholdMinutes));
        }
        setActiveSession(s);
        setSessionClosed(false);
        setCloseReason(null);
        setRemainingSessionSec(Number(s.remainingSeconds ?? 0));
        setAttendees(activeData.attendees || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isMockMode]);

  // Khi quay lại tab Điểm danh (và không có phiên đang chạy), làm mới nhẹ danh sách lớp & lịch hôm nay
  useEffect(() => {
    if (isVisible && !activeSession) {
      void loadClassrooms(true);
    }
  }, [isVisible]);

  const classroomsLoc = useMemo(() => {
    if (!truongLocId) return classrooms;
    return classrooms.filter((c) => c.truongHocId === truongLocId);
  }, [classrooms, truongLocId]);

  // Nhóm danh sách lớp theo Trường học để hiển thị <optgroup> gọn gàng
  const nhomLopTheoTruong = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const cls of classroomsLoc) {
      const key = cls.truongHoc?.tenTruong || 'Chưa gắn trường học';
      const arr = map.get(key) || [];
      arr.push(cls);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [classroomsLoc]);

  useEffect(() => {
    if (
      !activeSession &&
      classroomsLoc.length > 0 &&
      !classroomsLoc.some((c) => c.id === selectedClassId)
    ) {
      setSelectedClassId(classroomsLoc[0].id);
    }
  }, [classroomsLoc, selectedClassId, activeSession]);

  const selectedClass = useMemo(
    () => classrooms.find((c) => c.id === selectedClassId),
    [classrooms, selectedClassId],
  );

  // Tự động gợi ý số Buổi học tiếp theo (số buổi đã mở + 1) & cơ sở mặc định khi đổi lớp
  useEffect(() => {
    if (!selectedClass || activeSession) return;
    const nextSessionNum = (selectedClass.sessions?.length || 0) + 1;
    setSessionNumber(nextSessionNum);
    if (selectedClass.coSoId) {
      setCoSoDangChon(selectedClass.coSoId);
    }
    if (selectedClass.allowedRadius) {
      setAllowedRadius(Number(selectedClass.allowedRadius));
    }
  }, [selectedClass, activeSession]);

  const classRoster: RosterStudent[] = useMemo(
    () =>
      (selectedClass?.enrollments || [])
        .filter((e: any) => e?.student || e?.studentCode)
        .map((e: any) => ({
          studentId: e.student?.id || e.id,
          studentCode: e.student?.studentCode || e.studentCode || '---',
          fullName: e.student?.fullName || e.fullName || 'Sinh viên',
          phoneNumber: e.student?.phoneNumber || e.phoneNumber,
        })),
    [selectedClass],
  );

  const activeSessionId: string | undefined = activeSession?.id;
  const isQrOpen = Boolean(activeSessionId && !sessionClosed);

  const getBrowserCoordinates = (
    fallbackLat: number,
    fallbackLong: number,
  ): Promise<{ lat: number; long: number; source: 'LIVE' | 'DEFAULT' }> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        resolve({ lat: fallbackLat, long: fallbackLong, source: 'DEFAULT' });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            long: Number(pos.coords.longitude.toFixed(6)),
            source: 'LIVE',
          });
        },
        () => {
          resolve({ lat: fallbackLat, long: fallbackLong, source: 'DEFAULT' });
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 },
      );
    });
  };

  // Đếm ngược 10s xoay QR + Đếm ngược thời gian còn lại của phiên (tự động tắt QR khi hết giờ)
  useEffect(() => {
    if (!isQrOpen || !activeSessionId) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev > 1) return prev - 1;
        if (isMockMode) {
          setQrToken(
            `QR_${activeSessionId.slice(0, 8)}_${Date.now().toString(36)}`,
          );
        }
        return 10;
      });
      setRemainingSessionSec((prev) => {
        if (prev <= 1) {
          if (isMockMode) {
            setSessionClosed(true);
            setCloseReason('AUTO_EXPIRED');
            setQrToken('');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isQrOpen, activeSessionId, isMockMode]);

  // Kết nối Socket.IO thật khi không ở Mock Mode
  useEffect(() => {
    if (!activeSessionId || isMockMode) return;

    const s = io(`${SOCKET_URL}/attendance`, {
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      s.emit('join_session', { sessionId: activeSessionId });
    });

    s.on('qr_refresh', (payload: { qrToken: string }) => {
      setQrToken(payload.qrToken);
      setCountdown(10);
    });

    s.on('student_checked_in', (student: Attendee) => {
      setAttendees((prev) => {
        const idx = prev.findIndex((a) => a.studentId === student.studentId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = student;
          return next;
        }
        return [student, ...prev];
      });
    });

    s.on(
      'session_closed',
      (payload: { sessionId: string; reason?: 'MANUAL' | 'AUTO_EXPIRED' }) => {
        if (payload.sessionId !== activeSessionId) return;
        setSessionClosed(true);
        setCloseReason(payload.reason || 'AUTO_EXPIRED');
        setQrToken('');
        setRemainingSessionSec(0);
      },
    );

    socketRef.current = s;
    return () => {
      s.emit('leave_session', { sessionId: activeSessionId });
      s.disconnect();
      socketRef.current = null;
    };
  }, [activeSessionId, isMockMode]);

  const handleChonCaHomNay = (lopId: string, coSoId?: string | null) => {
    if (activeSession && !sessionClosed) return;
    setActiveSession(null);
    setSessionClosed(false);
    setCloseReason(null);
    setAttendees([]);
    setSelectedClassId(lopId);
    if (coSoId) {
      setCoSoDangChon(coSoId);
    }
  };

  const handleStartSession = async () => {
    if (!selectedClassId) return;
    const cls = classrooms.find((c) => c.id === selectedClassId);
    setLoading(true);
    setSessionClosed(false);
    setCloseReason(null);

    if (isMockMode) {
      const mockSessionId = 'a1b2c3d4-e5f6-4789-9abc-def012345678';
      setActiveSession({
        id: mockSessionId,
        className: cls?.name,
        allowedRadius: Number(allowedRadius),
        lateThresholdMinutes: Number(lateThresholdMinutes),
      });
      setQrToken(`QR_${mockSessionId.slice(0, 8)}_${Date.now().toString(36)}`);
      setCountdown(10);
      setRemainingSessionSec(Number(lateThresholdMinutes) * 60);
      setAttendees(MOCK_INITIAL_ATTENDEES);
      setLoading(false);
      return;
    }

    try {
      const coords = await getBrowserCoordinates(
        Number(cls?.defaultLat || 10.7769),
        Number(cls?.defaultLong || 106.7009),
      );
      setGpsSource(coords.source);

      const res = await apiClient.post('/attendance/sessions/start', {
        classId: selectedClassId,
        coSoId: coSoDangChon || undefined,
        sessionNumber: Number(sessionNumber),
        sessionLat: coords.lat,
        sessionLong: coords.long,
        allowedRadius: Number(allowedRadius),
        lateThresholdMinutes: Number(lateThresholdMinutes),
      });
      const sessionData = res.data.data.session;
      setActiveSession(sessionData);
      setRemainingSessionSec(Number(sessionData.lateThresholdMinutes || lateThresholdMinutes) * 60);
      setAttendees([]);
      void loadClassrooms(true);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Lỗi mở phiên điểm danh');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSession = async () => {
    if (!activeSession) return;
    if (!isMockMode) {
      await apiClient.post(`/attendance/sessions/${activeSession.id}/close`);
    }
    setSessionClosed(true);
    setCloseReason('MANUAL');
    setQrToken('');
    setRemainingSessionSec(0);
  };

  const handleResetToNewSession = () => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setActiveSession(null);
    setSessionClosed(false);
    setCloseReason(null);
    setQrToken('');
    setAttendees([]);
    void loadClassrooms(true);
  };

  const handleSimulateStudentScan = () => {
    const names = [
      { code: '2311060731', name: 'Võ Hoàng Gia Huy' },
      { code: '2311060219', name: 'Huỳnh Thị Mỹ Duyên' },
      { code: '2311061108', name: 'Phạm Nhật Minh' },
    ];
    const next = names[attendees.length % names.length];
    setAttendees((prev) => [
      {
        studentId: `sim-${Date.now()}`,
        studentCode: next.code,
        fullName: next.name,
        checkinTime: new Date().toISOString(),
        distanceMeters: Number((6 + Math.random() * 14).toFixed(1)),
        status: 'PRESENT',
      },
      ...prev,
    ]);
  };

  const submitManualCheckInCode = async (
    rawCode: string,
    targetStatus?: 'PRESENT' | 'LATE',
  ) => {
    if (!activeSession || !rawCode.trim()) return;
    const code = rawCode.trim().toUpperCase();
    const resolvedStatus = targetStatus || (sessionClosed ? 'LATE' : 'PRESENT');

    if (isMockMode) {
      setAttendees((prev) => [
        {
          studentId: `manual-${Date.now()}`,
          studentCode: code,
          fullName: `Sinh viên ${code} (${resolvedStatus === 'LATE' ? 'Đi muộn' : 'Duyệt tay'})`,
          checkinTime: new Date().toISOString(),
          distanceMeters: 0,
          status: resolvedStatus,
        },
        ...prev,
      ]);
      setManualStudentCode('');
      return;
    }

    setManualLoading(true);
    try {
      const res = await apiClient.post('/attendance/manual-check-in', {
        sessionId: activeSession.id,
        studentCode: code,
        status: resolvedStatus,
      });
      const rec = res.data.data?.record;
      if (rec) {
        setAttendees((prev) => {
          const idx = prev.findIndex((a) => a.studentId === rec.studentId);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = rec;
            return next;
          }
          return [rec, ...prev];
        });
      }
      setManualStudentCode('');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể điểm danh tay.');
    } finally {
      setManualLoading(false);
    }
  };

  const handleManualCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitManualCheckInCode(manualStudentCode);
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedClassId) return;
    setImporting(true);
    try {
      const [data, XLSX] = await Promise.all([
        file.arrayBuffer(),
        import('xlsx'),
      ]);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);

      const students = rows
        .map((r) => ({
          studentCode: String(
            r.MSSV || r.mssv || r.studentCode || r['Mã SV'] || r['Mã sinh viên'] || '',
          ).trim(),
          fullName: String(
            r['Họ và tên'] || r['Họ tên'] || r.fullName || r.name || '',
          ).trim(),
          phoneNumber: String(
            r['SĐT'] || r['Số điện thoại'] || r.phoneNumber || r.phone || '',
          ).trim(),
        }))
        .filter((s) => s.studentCode);

      if (students.length === 0) {
        alert('File Excel không có dữ liệu hợp lệ (cần cột MSSV, Họ và tên).');
        return;
      }

      if (!isMockMode) {
        const res = await apiClient.post(
          `/classrooms/${selectedClassId}/import-students`,
          { students },
        );
        const imported = res.data.data?.importedCount ?? students.length;
        await loadClassrooms(true);
        alert(`Đã nhập thành công ${imported} sinh viên vào lớp!`);
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Lỗi khi đọc hoặc import file Excel.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const mergedRows = useMemo(() => {
    const attendeeMap = new Map(attendees.map((a) => [a.studentId, a]));
    const rows = [
      ...attendees.map((a) => ({
        studentId: a.studentId,
        studentCode: a.studentCode,
        fullName: a.fullName,
        checkinTime: a.checkinTime,
        distanceMeters: a.distanceMeters,
        status: a.status || 'PRESENT',
      })),
      ...classRoster
        .filter((r) => !attendeeMap.has(r.studentId))
        .map((r) => ({
          studentId: r.studentId,
          studentCode: r.studentCode,
          fullName: r.fullName,
          checkinTime: null as string | null,
          distanceMeters: null as number | null,
          status: 'ABSENT',
        })),
    ];
    return rows;
  }, [attendees, classRoster]);

  const soCoMat = mergedRows.filter(
    (r) => r.status === 'PRESENT' || r.status === 'LATE',
  ).length;

  const handleExportExcel = async () => {
    if (mergedRows.length === 0) return;
    const XLSX = await import('xlsx');
    const rows = mergedRows.map((a, idx) => ({
      STT: idx + 1,
      MSSV: a.studentCode,
      'Họ và tên': a.fullName,
      'Giờ điểm danh': a.checkinTime
        ? new Date(a.checkinTime).toLocaleTimeString('vi-VN')
        : '—',
      'Khoảng cách GPS (m)': a.distanceMeters ?? '—',
      'Trạng thái':
        a.status === 'PRESENT'
          ? 'Có mặt'
          : a.status === 'LATE'
          ? 'Đi muộn'
          : sessionClosed
          ? 'Vắng'
          : 'Chưa điểm danh',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DiemDanh');
    XLSX.writeFile(wb, `DiemDanh_Buoi${sessionNumber}.xlsx`);
  };

  const qrPayload =
    isQrOpen && activeSession && qrToken ? `${activeSession.id}|${qrToken}` : '';

  const danhSachCaHomNay = [
    ...(lichHomNay?.lichCoDinh || []).map((ca) => ({
      id: ca.id,
      loai: 'CO_DINH' as const,
      lopHocId: ca.lopHocId,
      coSoId: ca.coSoId,
      maLop: ca.lopHoc?.code || '',
      tenLop: ca.lopHoc?.name || 'Lớp học phần',
      phong: ca.maPhong || ca.lopHoc?.roomCode || '',
      khungGio: `${String(ca.gioBatDau).slice(0, 5)} – ${String(ca.gioKetThuc).slice(0, 5)}`,
    })),
    ...(lichHomNay?.lichHocBu || []).map((buoi) => ({
      id: buoi.id,
      loai: 'HOC_BU' as const,
      lopHocId: buoi.lopHocId,
      coSoId: buoi.coSoId,
      maLop: buoi.lopHoc?.code || '',
      tenLop: buoi.lopHoc?.name || 'Buổi học bù',
      phong: buoi.maPhong || buoi.lopHoc?.roomCode || '',
      khungGio: `${String(buoi.gioBatDau).slice(0, 5)} – ${String(buoi.gioKetThuc).slice(0, 5)}`,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Dải Ca dạy hôm nay (chọn nhanh 1 chạm để điền Lớp + Cơ sở GPS + Buổi tiếp theo) */}
      {danhSachCaHomNay.length > 0 && (
        <section className="rounded-xl border border-slate-200/90 bg-white p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarDays size={16} className="text-[#0068ff]" />
              <span>Ca dạy hôm nay ({lichHomNay?.ngayHomNay})</span>
            </div>
            <span className="text-xs text-slate-500">
              Bấm vào ca dạy để chọn nhanh lớp và cơ sở GPS
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {danhSachCaHomNay.map((ca) => {
              const dangChon = ca.lopHocId === selectedClassId;
              return (
                <button
                  key={ca.id}
                  type="button"
                  disabled={isQrOpen}
                  onClick={() => handleChonCaHomNay(ca.lopHocId, ca.coSoId)}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-60 ${
                    dangChon
                      ? 'border-[#0068ff] bg-[#0068ff]/[0.06]'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold tabular-nums text-[#0068ff]">
                        {ca.khungGio}
                      </span>
                      {ca.loai === 'HOC_BU' && (
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          Học bù
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[13px] font-semibold text-slate-900">
                      {ca.maLop} — {ca.tenLop}
                    </p>
                    <p className="text-xs text-slate-500">Phòng {ca.phong}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Header & Session Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Màn chiếu điểm danh trực tiếp
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mã QR đổi mới mỗi 10 giây, tự động tắt QR và chốt vắng khi hết thời gian mở phiên.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="class-select"
              className="block text-[13px] font-medium text-slate-600"
            >
              Lớp học phần
            </label>
            <select
              id="class-select"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={!!activeSession}
              className="mt-1 max-w-[300px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#0068ff] focus:outline-none disabled:bg-slate-100"
            >
              {nhomLopTheoTruong.map(([tenTruong, dsLop]) => (
                <optgroup key={tenTruong} label={tenTruong}>
                  {dsLop.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name} ({c.roomCode})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {danhSachCoSo.length > 0 && (
            <div>
              <label
                htmlFor="coso-select"
                className="block text-[13px] font-medium text-slate-600"
              >
                Cơ sở dạy học
              </label>
              <select
                id="coso-select"
                value={coSoDangChon}
                onChange={(e) => {
                  const id = e.target.value;
                  setCoSoDangChon(id);
                  const cs = danhSachCoSo.find((item) => item.id === id);
                  if (cs?.banKinhMacDinh) {
                    setAllowedRadius(Number(cs.banKinhMacDinh));
                  }
                }}
                disabled={!!activeSession}
                className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#0068ff] focus:outline-none disabled:bg-slate-100"
              >
                <option value="">Tự động theo GPS / Lớp</option>
                {danhSachCoSo.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    {cs.tenCoSo} ({cs.banKinhMacDinh} m)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="session-num"
              className="block text-[13px] font-medium text-slate-600"
            >
              Buổi học
            </label>
            <input
              id="session-num"
              type="number"
              min={1}
              value={sessionNumber}
              onChange={(e) => setSessionNumber(Number(e.target.value))}
              disabled={!!activeSession}
              className="mt-1 w-20 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium tabular-nums text-slate-900 focus:border-[#0068ff] focus:outline-none disabled:bg-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="radius-input"
              className="block text-[13px] font-medium text-slate-600"
            >
              Bán kính (m)
            </label>
            <input
              id="radius-input"
              type="number"
              min={10}
              max={500}
              value={allowedRadius}
              onChange={(e) => setAllowedRadius(Number(e.target.value))}
              disabled={!!activeSession}
              className="mt-1 w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium tabular-nums text-slate-900 focus:border-[#0068ff] focus:outline-none disabled:bg-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="late-input"
              className="block text-[13px] font-medium text-slate-600"
            >
              Mở QR (phút)
            </label>
            <input
              id="late-input"
              type="number"
              min={1}
              max={180}
              value={lateThresholdMinutes}
              onChange={(e) => setLateThresholdMinutes(Number(e.target.value))}
              disabled={!!activeSession}
              className="mt-1 w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium tabular-nums text-slate-900 focus:border-[#0068ff] focus:outline-none disabled:bg-slate-100"
            />
          </div>

          {!activeSession ? (
            <button
              onClick={handleStartSession}
              disabled={loading || classroomsLoc.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0068ff] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc] disabled:opacity-50"
            >
              <Play size={16} /> Mở phiên điểm danh
            </button>
          ) : !sessionClosed ? (
            <button
              onClick={handleCloseSession}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
            >
              <Square size={16} /> Đóng phiên & Chốt vắng
            </button>
          ) : (
            <button
              onClick={handleResetToNewSession}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <RotateCcw size={16} /> Bắt đầu buổi mới
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Projector QR Stage */}
        <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 lg:col-span-5">
          {isQrOpen && qrPayload ? (
            <>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold tabular-nums text-[#0068ff]">
                <Clock size={14} />
                Tự động tắt QR sau: {formatMMSS(remainingSessionSec)}
              </div>

              <div className="rounded-2xl border-2 border-[#0068ff] bg-white p-5">
                <QRCodeSVG value={qrPayload} size={272} level="M" />
              </div>

              <div className="mt-5 flex items-baseline gap-2 text-slate-900">
                <span className="text-sm font-medium text-slate-600">
                  Đổi mã sau
                </span>
                <span className="text-3xl font-bold tabular-nums text-[#0068ff]">
                  {countdown}s
                </span>
              </div>

              <div className="mt-4 w-full divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 py-2 text-[13px] text-slate-600">
                {activeSession.tenCoSoSnapshot && (
                  <div className="flex items-center justify-between py-2">
                    <span>Cơ sở dạy học</span>
                    <span className="font-semibold text-slate-900">
                      {activeSession.tenCoSoSnapshot}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between py-2">
                  <span>Tọa độ tâm GPS</span>
                  <span className="inline-flex items-center gap-1 font-medium tabular-nums text-slate-800">
                    <MapPin size={14} className="text-emerald-600" />
                    {Number(activeSession.sessionLat || 0).toFixed(5)},{' '}
                    {Number(activeSession.sessionLong || 0).toFixed(5)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span>Nguồn GPS & Bán kính</span>
                  <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-emerald-700">
                    {gpsSource === 'LIVE' ? 'GPS Giảng viên' : 'Tọa độ lớp'} ·{' '}
                    {activeSession.allowedRadius} m
                  </span>
                </div>
              </div>

              {isMockMode && (
                <button
                  onClick={handleSimulateStudentScan}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <UserPlus size={15} /> Giả lập sinh viên quét QR
                </button>
              )}
            </>
          ) : activeSession && sessionClosed ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                {closeReason === 'AUTO_EXPIRED'
                  ? 'Đã hết thời gian quét QR'
                  : 'Đã đóng phiên điểm danh'}
              </div>
              <p className="text-base font-bold text-slate-900">
                Mã QR đã tự động tắt — Buổi {activeSession.sessionNumber}
              </p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-slate-600">
                Toàn bộ sinh viên chưa quét mã đã được chốt <strong>Vắng</strong> và lưu vào lịch sử chuyên cần. Bạn vẫn có thể bấm{' '}
                <strong>Điểm danh muộn</strong> ở bảng bên cạnh cho sinh viên đến trễ.
              </p>
              <button
                type="button"
                onClick={handleResetToNewSession}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw size={15} /> Mở buổi điểm danh mới
              </button>
            </div>
          ) : (
            <div className="py-20 text-center">
              <p className="text-base font-semibold text-slate-800">
                Phiên điểm danh chưa mở
              </p>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Chọn ca dạy hôm nay hoặc lớp học ở thanh trên rồi bấm Mở phiên điểm danh để phát mã QR động.
              </p>
            </div>
          )}
        </section>

        {/* Right: Realtime Attendance Feed + Full Class Roster */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.01em] text-slate-900">
                Danh sách lớp ({soCoMat} / {Math.max(classRoster.length, mergedRows.length)} có mặt)
              </h2>
              <p className="text-xs text-slate-500">
                {sessionClosed
                  ? 'Phiên đã tắt QR: bấm "Điểm danh muộn" để chuyển sinh viên vắng sang Đi muộn.'
                  : 'Hiển thị toàn bộ sĩ số đã ghi danh hoặc Import Excel của lớp.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeSession && (
                <form onSubmit={handleManualCheckIn} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={
                      sessionClosed
                        ? 'Nhập MSSV điểm danh muộn…'
                        : 'Nhập MSSV điểm danh tay…'
                    }
                    value={manualStudentCode}
                    onChange={(e) => setManualStudentCode(e.target.value)}
                    className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] text-slate-900 focus:border-[#0068ff] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={manualLoading || !manualStudentCode.trim()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
                  >
                    {sessionClosed ? 'Ghi muộn' : 'Duyệt tay'}
                  </button>
                </form>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportExcel}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing || !selectedClassId}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-[#0068ff] transition-colors hover:bg-blue-100 disabled:opacity-40"
              >
                <Upload size={15} /> {importing ? 'Đang nhập...' : 'Import Excel'}
              </button>
              <button
                onClick={handleExportExcel}
                disabled={mergedRows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <Download size={15} /> Xuất Excel
              </button>
            </div>
          </div>

          {mergedRows.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center rounded-xl bg-slate-50 px-6 text-center text-sm text-slate-500">
              <p className="font-medium text-slate-700">Lớp học này chưa có sinh viên nào.</p>
              <p className="mt-1 text-xs">
                Bấm nút <strong>Import Excel</strong> ở góc trên để tải danh sách sinh viên (cột <code>MSSV</code>, <code>Họ và tên</code>, <code>SĐT</code>) hoặc đợi sinh viên đăng ký lớp trên Mini App.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-[13px] font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 pr-4">MSSV</th>
                    <th className="py-3 pr-4">Họ và tên</th>
                    <th className="py-3 pr-4">Giờ điểm danh</th>
                    <th className="py-3 pr-4">Khoảng cách</th>
                    <th className="py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mergedRows.map((sv) => (
                    <tr key={sv.studentId} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-semibold tabular-nums text-[#0068ff]">
                        {sv.studentCode}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {sv.fullName}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-slate-600">
                        {sv.checkinTime
                          ? new Date(sv.checkinTime).toLocaleTimeString('vi-VN')
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 font-medium tabular-nums text-emerald-700">
                        {sv.distanceMeters !== null ? `${sv.distanceMeters} m` : '—'}
                      </td>
                      <td className="py-3">
                        {sv.status === 'ABSENT' ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                                sessionClosed
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {sessionClosed ? 'Vắng' : 'Chưa điểm danh'}
                            </span>
                            {activeSession && sv.studentCode !== '---' && (
                              <button
                                type="button"
                                disabled={manualLoading}
                                onClick={() =>
                                  submitManualCheckInCode(
                                    sv.studentCode,
                                    sessionClosed ? 'LATE' : 'PRESENT',
                                  )
                                }
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12px] font-semibold disabled:opacity-40 ${
                                  sessionClosed
                                    ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                <Check size={12} />
                                {sessionClosed ? 'Điểm danh muộn' : 'Duyệt tay'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-medium ${
                              sv.status === 'LATE'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {sv.status === 'LATE' ? 'Đi muộn' : 'Có mặt'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
