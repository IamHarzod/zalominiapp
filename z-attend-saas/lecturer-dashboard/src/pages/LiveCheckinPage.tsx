import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { io, Socket } from 'socket.io-client';
import * as XLSX from 'xlsx';
import { Play, Square, Download, MapPin, UserPlus } from 'lucide-react';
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

interface LiveCheckinPageProps {
  isMockMode: boolean;
}

export const LiveCheckinPage: React.FC<LiveCheckinPageProps> = ({ isMockMode }) => {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [sessionNumber, setSessionNumber] = useState(12);
  const [allowedRadius, setAllowedRadius] = useState(50);
  const [lateThresholdMinutes, setLateThresholdMinutes] = useState(15);
  const [manualStudentCode, setManualStudentCode] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  const [activeSession, setActiveSession] = useState<any>(null);
  const [qrToken, setQrToken] = useState('');
  const [countdown, setCountdown] = useState(10);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isMockMode) {
      setClassrooms(MOCK_CLASSROOMS);
      setSelectedClassId(MOCK_CLASSROOMS[0].id);
      return;
    }

    apiClient
      .get('/classrooms')
      .then((res) => {
        const list = res.data.data || [];
        if (list.length > 0) {
          setClassrooms(list);
          setSelectedClassId(list[0].id);
        } else {
          setClassrooms(MOCK_CLASSROOMS);
          setSelectedClassId(MOCK_CLASSROOMS[0].id);
        }
      })
      .catch(() => {
        setClassrooms(MOCK_CLASSROOMS);
        setSelectedClassId(MOCK_CLASSROOMS[0].id);
      });
  }, [isMockMode]);

  // Đếm ngược 10s và xoay QR (hoạt động cả ở Live WebSocket và Mock Mode)
  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev > 1) return prev - 1;
        if (isMockMode) {
          setQrToken(
            `QR_${activeSession.id.slice(0, 8)}_${Date.now().toString(36)}`,
          );
        }
        return 10;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSession, isMockMode]);

  // Kết nối Socket.IO thật khi không ở Mock Mode
  useEffect(() => {
    if (!activeSession || isMockMode) return;

    const s = io(`${SOCKET_URL}/attendance`, {
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      s.emit('join_session', { sessionId: activeSession.id });
    });

    s.on('qr_refresh', (payload: { qrToken: string }) => {
      setQrToken(payload.qrToken);
      setCountdown(10);
    });

    s.on('student_checked_in', (student: Attendee) => {
      setAttendees((prev) => {
        if (prev.some((a) => a.studentId === student.studentId)) return prev;
        return [student, ...prev];
      });
    });

    setSocket(s);
    return () => {
      s.emit('leave_session', { sessionId: activeSession.id });
      s.disconnect();
    };
  }, [activeSession, isMockMode]);

  const handleStartSession = async () => {
    if (!selectedClassId) return;
    const cls = classrooms.find((c) => c.id === selectedClassId);
    setLoading(true);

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
      setAttendees(MOCK_INITIAL_ATTENDEES);
      setLoading(false);
      return;
    }

    try {
      const res = await apiClient.post('/attendance/sessions/start', {
        classId: selectedClassId,
        sessionNumber: Number(sessionNumber),
        sessionLat: Number(cls?.defaultLat || 10.7769),
        sessionLong: Number(cls?.defaultLong || 106.7009),
        allowedRadius: Number(allowedRadius),
        lateThresholdMinutes: Number(lateThresholdMinutes),
      });
      setActiveSession(res.data.data.session);
      setAttendees([]);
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
      socket?.disconnect();
    }
    setActiveSession(null);
    setQrToken('');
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
      },
      ...prev,
    ]);
  };

  const handleManualCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !manualStudentCode.trim()) return;
    const code = manualStudentCode.trim().toUpperCase();

    if (isMockMode) {
      setAttendees((prev) => [
        {
          studentId: `manual-${Date.now()}`,
          studentCode: code,
          fullName: `Sinh viên ${code} (Điểm danh tay)`,
          checkinTime: new Date().toISOString(),
          distanceMeters: 0,
          status: 'PRESENT',
        },
        ...prev,
      ]);
      setManualStudentCode('');
      return;
    }

    setManualLoading(true);
    try {
      await apiClient.post('/attendance/manual-check-in', {
        sessionId: activeSession.id,
        studentCode: code,
      });
      setManualStudentCode('');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể điểm danh tay.');
    } finally {
      setManualLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (attendees.length === 0) return;
    const rows = attendees.map((a, idx) => ({
      STT: idx + 1,
      MSSV: a.studentCode,
      'Họ và tên': a.fullName,
      'Giờ điểm danh': new Date(a.checkinTime).toLocaleTimeString('vi-VN'),
      'Khoảng cách GPS (m)': a.distanceMeters,
      'Trạng thái': 'Có mặt',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DiemDanh');
    XLSX.writeFile(wb, `DiemDanh_Buoi${sessionNumber}.xlsx`);
  };

  const qrPayload =
    activeSession && qrToken ? `${activeSession.id}|${qrToken}` : '';

  return (
    <div className="space-y-6">
      {/* Header & Session Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Màn chiếu điểm danh trực tiếp
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mã QR tự động đổi mới mỗi 10 giây và đối chiếu khoảng cách GPS phòng học.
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
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#0068ff] focus:outline-none disabled:bg-slate-100"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name} ({c.roomCode})
                </option>
              ))}
            </select>
          </div>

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
              Muộn sau (phút)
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
              disabled={loading || classrooms.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0068ff] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc] disabled:opacity-50"
            >
              <Play size={16} /> Mở phiên điểm danh
            </button>
          ) : (
            <button
              onClick={handleCloseSession}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
            >
              <Square size={16} /> Đóng phiên
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Projector QR Stage */}
        <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 lg:col-span-5">
          {activeSession && qrPayload ? (
            <>
              <div className="rounded-2xl border-2 border-[#0068ff] bg-white p-5">
                <QRCodeSVG value={qrPayload} size={272} level="M" />
              </div>

              <div className="mt-6 flex items-baseline gap-2 text-slate-900">
                <span className="text-sm font-medium text-slate-600">
                  Đổi mã sau
                </span>
                <span className="text-3xl font-bold tabular-nums text-[#0068ff]">
                  {countdown}s
                </span>
              </div>

              <div className="mt-4 w-full divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 py-2 text-[13px] text-slate-600">
                <div className="flex items-center justify-between py-2">
                  <span>Bán kính GPS</span>
                  <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-emerald-700">
                    <MapPin size={14} /> {activeSession.allowedRadius} m
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 py-2">
                  <span>Mã phiên</span>
                  <span className="truncate font-medium tabular-nums text-slate-800">
                    {activeSession.id.slice(0, 18)}…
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
          ) : (
            <div className="py-20 text-center">
              <p className="text-base font-semibold text-slate-800">
                Phiên điểm danh chưa mở
              </p>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Chọn lớp học ở thanh trên và bấm Mở phiên điểm danh để phát mã QR động lên màn chiếu.
              </p>
            </div>
          )}
        </section>

        {/* Right: Realtime Attendance Feed */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-[-0.01em] text-slate-900">
              Danh sách có mặt ({attendees.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {activeSession && (
                <form onSubmit={handleManualCheckIn} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Nhập MSSV điểm danh tay…"
                    value={manualStudentCode}
                    onChange={(e) => setManualStudentCode(e.target.value)}
                    className="w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] text-slate-900 focus:border-[#0068ff] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={manualLoading || !manualStudentCode.trim()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
                  >
                    Duyệt tay
                  </button>
                </form>
              )}
              <button
                onClick={handleExportExcel}
                disabled={attendees.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <Download size={15} /> Xuất Excel
              </button>
            </div>
          </div>

          {attendees.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
              Đang chờ sinh viên quét mã QR trên Zalo Mini App…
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
                  {attendees.map((sv) => (
                    <tr key={sv.studentId} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-semibold tabular-nums text-[#0068ff]">
                        {sv.studentCode}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {sv.fullName}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-slate-600">
                        {new Date(sv.checkinTime).toLocaleTimeString('vi-VN')}
                      </td>
                      <td className="py-3 pr-4 font-medium tabular-nums text-emerald-700">
                        {sv.distanceMeters} m
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-medium ${
                            sv.status === 'LATE'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {sv.status === 'LATE' ? 'Đi muộn' : 'Có mặt'}
                        </span>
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
