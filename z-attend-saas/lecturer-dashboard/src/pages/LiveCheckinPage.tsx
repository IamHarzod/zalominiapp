import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { io, Socket } from 'socket.io-client';
import * as XLSX from 'xlsx';
import {
  Play,
  Square,
  Download,
  Users,
  MapPin,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import apiClient, { SOCKET_URL } from '../services/api';

interface Attendee {
  studentId: string;
  studentCode: string;
  fullName: string;
  checkinTime: string;
  distanceMeters: number;
}

export const LiveCheckinPage: React.FC = () => {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [sessionNumber, setSessionNumber] = useState(1);

  const [activeSession, setActiveSession] = useState<any>(null);
  const [qrToken, setQrToken] = useState('');
  const [countdown, setCountdown] = useState(10);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient
      .get('/classrooms')
      .then((res) => {
        const list = res.data.data || [];
        setClassrooms(list);
        if (list.length > 0) setSelectedClassId(list[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 10));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSession]);

  useEffect(() => {
    if (!activeSession) return;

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
  }, [activeSession]);

  const handleCreateQuickClass = async () => {
    setLoading(true);
    try {
      const res = await apiClient.post('/classrooms', {
        code: `IT_${Math.floor(100 + Math.random() * 900)}`,
        name: 'Phát triển Ứng dụng Di động (Zalo Mini App)',
        roomCode: 'Phòng B2.04',
        defaultLat: 10.7769,
        defaultLong: 106.7009,
        allowedRadius: 100,
      });
      const created = res.data.data;
      setClassrooms((prev) => [created, ...prev]);
      setSelectedClassId(created.id);
    } catch {
      alert('Không thể tạo lớp mẫu. Hãy đảm bảo Backend đang chạy ở cổng 4000.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartSession = async () => {
    if (!selectedClassId) return;
    const cls = classrooms.find((c) => c.id === selectedClassId);
    setLoading(true);
    try {
      const res = await apiClient.post('/attendance/sessions/start', {
        classId: selectedClassId,
        sessionNumber: Number(sessionNumber),
        sessionLat: Number(cls?.defaultLat || 10.7769),
        sessionLong: Number(cls?.defaultLong || 106.7009),
        allowedRadius: Number(cls?.allowedRadius || 100),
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
    await apiClient.post(`/attendance/sessions/${activeSession.id}/close`);
    socket?.disconnect();
    setActiveSession(null);
    setQrToken('');
  };

  const handleExportExcel = () => {
    if (attendees.length === 0) {
      alert('Chưa có sinh viên nào điểm danh.');
      return;
    }
    const rows = attendees.map((a, idx) => ({
      STT: idx + 1,
      MSSV: a.studentCode,
      'Họ và Tên': a.fullName,
      'Giờ Check-in': new Date(a.checkinTime).toLocaleTimeString('vi-VN'),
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          {classrooms.length === 0 ? (
            <button
              onClick={handleCreateQuickClass}
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              + Tạo nhanh Lớp học Demo
            </button>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-500">
                  Lớp học phần
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  disabled={!!activeSession}
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.name} ({c.roomCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">
                  Buổi số
                </label>
                <input
                  type="number"
                  min={1}
                  value={sessionNumber}
                  onChange={(e) => setSessionNumber(Number(e.target.value))}
                  disabled={!!activeSession}
                  className="mt-1 w-20 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                />
              </div>
            </>
          )}
        </div>

        <div>
          {!activeSession ? (
            <button
              onClick={handleStartSession}
              disabled={loading || classrooms.length === 0}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <Play size={18} /> MỞ PHIÊN ĐIỂM DANH LIVE
            </button>
          ) : (
            <button
              onClick={handleCloseSession}
              className="flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
            >
              <Square size={18} /> ĐÓNG PHIÊN
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm lg:col-span-5">
          {activeSession && qrPayload ? (
            <>
              <div className="mb-4 flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-sm font-semibold text-blue-700">
                <ShieldCheck size={18} />
                <span>QR Động Chống Gian Lận (Xoay mỗi 10s)</span>
              </div>
              <div className="rounded-3xl border-4 border-blue-600 bg-white p-6 shadow-xl">
                <QRCodeSVG value={qrPayload} size={290} level="M" />
              </div>
              <div className="mt-6 flex items-center gap-2 text-lg font-bold text-slate-800">
                <RefreshCw size={20} className="animate-spin text-blue-600" />
                <span>
                  Đổi mã sau:{' '}
                  <span className="text-2xl text-rose-600">{countdown}s</span>
                </span>
              </div>
              <div className="mt-4 w-full rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
                <p>
                  <strong>Session ID:</strong> {activeSession.id}
                </p>
                <p className="mt-1 truncate">
                  <strong>QR Token:</strong> {qrToken}
                </p>
                <p className="mt-1 flex items-center justify-center gap-1 text-emerald-600">
                  <MapPin size={14} /> Bán kính GPS: {activeSession.allowedRadius}m
                </p>
              </div>
            </>
          ) : (
            <div className="py-24 text-center text-slate-400">
              <Play size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium text-slate-600">Chưa có phiên điểm danh</p>
              <p className="mt-1 text-sm">
                Bấm "MỞ PHIÊN ĐIỂM DANH LIVE" để chiếu QR động lên màn hình
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="text-blue-600" size={22} />
              <h3 className="text-lg font-bold text-slate-800">
                Sinh viên vừa điểm danh ({attendees.length})
              </h3>
            </div>
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={16} /> Xuất Excel
            </button>
          </div>

          {attendees.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-400">
              Đang chờ sinh viên quét mã QR trên Zalo Mini App...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">MSSV</th>
                    <th className="px-4 py-3">Họ và Tên</th>
                    <th className="px-4 py-3">Giờ Check-in</th>
                    <th className="px-4 py-3">Khoảng cách GPS</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendees.map((sv) => (
                    <tr key={sv.studentId} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-blue-700">
                        {sv.studentCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {sv.fullName}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(sv.checkinTime).toLocaleTimeString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 font-medium text-emerald-600">
                        {sv.distanceMeters}m
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={12} /> Có mặt
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
