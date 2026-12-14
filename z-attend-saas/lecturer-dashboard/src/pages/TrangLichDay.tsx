import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, MapPin, Play, Plus, Trash2 } from 'lucide-react';
import apiClient from '../services/api';
import { MOCK_CLASSROOMS } from '../data/mockData';

interface TrangLichDayProps {
  isMockMode: boolean;
  onMoDiemDanh?: () => void;
}

const CAC_THU = [
  { giaTri: 2, nhan: 'Thứ 2', vietTat: 'T2' },
  { giaTri: 3, nhan: 'Thứ 3', vietTat: 'T3' },
  { giaTri: 4, nhan: 'Thứ 4', vietTat: 'T4' },
  { giaTri: 5, nhan: 'Thứ 5', vietTat: 'T5' },
  { giaTri: 6, nhan: 'Thứ 6', vietTat: 'T6' },
  { giaTri: 7, nhan: 'Thứ 7', vietTat: 'T7' },
  { giaTri: 8, nhan: 'Chủ nhật', vietTat: 'CN' },
];

function layThuHomNayVN(): number {
  const vnNow = new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }),
  );
  const day = vnNow.getDay();
  return day === 0 ? 8 : day + 1;
}

const MOCK_LICH_DAY = [
  {
    id: 'mock-ld-1',
    lopHocId: MOCK_CLASSROOMS[0]?.id || 'mock-cls-1',
    thuTrongTuan: layThuHomNayVN(),
    gioBatDau: '07:30:00',
    gioKetThuc: '09:30:00',
    maPhong: 'B2.04',
    lopHoc: MOCK_CLASSROOMS[0] || { code: 'IT001', name: 'Phát triển Ứng dụng Di động', roomCode: 'B2.04' },
    coSoDayHoc: { tenCoSo: 'Cơ sở 1 — Quận 1' },
  },
];

export const TrangLichDay: React.FC<TrangLichDayProps> = ({
  isMockMode,
  onMoDiemDanh,
}) => {
  const [danhSachLich, setDanhSachLich] = useState<any[]>([]);
  const [danhSachLop, setDanhSachLop] = useState<any[]>([]);
  const [danhSachCoSo, setDanhSachCoSo] = useState<any[]>([]);
  const [thuDangChon, setThuDangChon] = useState<number>(0); // 0 = Tất cả các thứ
  const [dangTai, setDangTai] = useState(false);
  const [hienModal, setHienModal] = useState(false);

  // Form state
  const [lopHocId, setLopHocId] = useState('');
  const [coSoId, setCoSoId] = useState('');
  const [thuTrongTuan, setThuTrongTuan] = useState<number>(layThuHomNayVN());
  const [gioBatDau, setGioBatDau] = useState('07:30');
  const [gioKetThuc, setGioKetThuc] = useState('09:30');
  const [maPhong, setMaPhong] = useState('');
  const [dangLuu, setDangLuu] = useState(false);

  const thuHomNay = useMemo(() => layThuHomNayVN(), []);

  const taiDuLieu = async () => {
    if (isMockMode) {
      setDanhSachLich(MOCK_LICH_DAY);
      setDanhSachLop(MOCK_CLASSROOMS);
      setLopHocId(MOCK_CLASSROOMS[0]?.id || '');
      return;
    }
    setDangTai(true);
    try {
      const [resLich, resLop, resCoSo] = await Promise.all([
        apiClient.get('/lich-day'),
        apiClient.get('/classrooms'),
        apiClient.get('/co-so-day-hoc'),
      ]);
      const dsLich = resLich.data.data || [];
      const dsLop = resLop.data.data || [];
      const dsCoSo = resCoSo.data.data || [];
      setDanhSachLich(dsLich);
      setDanhSachLop(dsLop);
      setDanhSachCoSo(dsCoSo);
      if (dsLop.length > 0 && !lopHocId) {
        setLopHocId(dsLop[0].id);
      }
    } catch {
      setDanhSachLich([]);
    } finally {
      setDangTai(false);
    }
  };

  useEffect(() => {
    taiDuLieu();
  }, [isMockMode]);

  const lichDaLoc = useMemo(() => {
    if (thuDangChon === 0) return danhSachLich;
    return danhSachLich.filter((l) => Number(l.thuTrongTuan) === thuDangChon);
  }, [danhSachLich, thuDangChon]);

  const lichTheoThu = useMemo(() => {
    const nhom = new Map<number, any[]>();
    for (const item of lichDaLoc) {
      const thu = Number(item.thuTrongTuan);
      const arr = nhom.get(thu) || [];
      arr.push(item);
      nhom.set(thu, arr);
    }
    return Array.from(nhom.entries()).sort((a, b) => a[0] - b[0]);
  }, [lichDaLoc]);

  const handleTaoLich = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lopHocId) return;

    if (isMockMode) {
      const lop = danhSachLop.find((c) => c.id === lopHocId);
      setDanhSachLich((prev) => [
        ...prev,
        {
          id: `mock-ld-${Date.now()}`,
          lopHocId,
          thuTrongTuan,
          gioBatDau: `${gioBatDau}:00`,
          gioKetThuc: `${gioKetThuc}:00`,
          maPhong: maPhong || lop?.roomCode || '',
          lopHoc: lop,
        },
      ]);
      setHienModal(false);
      return;
    }

    setDangLuu(true);
    try {
      await apiClient.post('/lich-day', {
        lopHocId,
        coSoId: coSoId || undefined,
        thuTrongTuan: Number(thuTrongTuan),
        gioBatDau,
        gioKetThuc,
        maPhong: maPhong.trim() || undefined,
      });
      setHienModal(false);
      setMaPhong('');
      await taiDuLieu();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể tạo lịch dạy (kiểm tra trùng giờ).');
    } finally {
      setDangLuu(false);
    }
  };

  const handleXoaLich = async (id: string) => {
    if (!window.confirm('Xác nhận xóa ca dạy này khỏi lịch tuần?')) return;
    if (isMockMode) {
      setDanhSachLich((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    try {
      await apiClient.delete(`/lich-day/${id}`);
      await taiDuLieu();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể xóa lịch dạy.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Lịch dạy cố định hàng tuần
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý thời khóa biểu theo thứ (múi giờ Việt Nam UTC+7), tự động phát hiện trùng giờ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHienModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
        >
          <Plus size={16} /> Thêm lịch dạy
        </button>
      </div>

      {/* Bộ lọc theo thứ */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setThuDangChon(0)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            thuDangChon === 0
              ? 'bg-[#0068ff] text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Tất cả ({danhSachLich.length})
        </button>
        {CAC_THU.map((t) => {
          const laHomNay = t.giaTri === thuHomNay;
          const dangChon = thuDangChon === t.giaTri;
          return (
            <button
              key={t.giaTri}
              type="button"
              onClick={() => setThuDangChon(t.giaTri)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                dangChon
                  ? 'bg-[#0068ff] text-white'
                  : laHomNay
                  ? 'border border-[#0068ff]/40 bg-[#0068ff]/5 text-[#0068ff]'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.vietTat}
              {laHomNay ? ' · Hôm nay' : ''}
            </button>
          );
        })}
      </div>

      {/* Danh sách lịch theo thứ */}
      {dangTai ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Đang tải lịch dạy…
        </div>
      ) : lichTheoThu.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
          <CalendarDays size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">
            Chưa có lịch dạy nào
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Bấm “Thêm lịch dạy” để khai báo khung giờ cố định cho lớp học phần.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {lichTheoThu.map(([thu, danhSach]) => {
            const nhanThu = CAC_THU.find((t) => t.giaTri === thu)?.nhan || `Thứ ${thu}`;
            const laHomNay = thu === thuHomNay;
            return (
              <section
                key={thu}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div
                  className={`flex items-center justify-between border-b border-slate-100 px-5 py-3 ${
                    laHomNay ? 'bg-[#0068ff]/5' : 'bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900">{nhanThu}</h2>
                    {laHomNay && (
                      <span className="rounded-full bg-[#0068ff] px-2 py-0.5 text-[11px] font-semibold text-white">
                        Hôm nay
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {danhSach.length} ca dạy
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {danhSach.map((ca) => (
                    <div
                      key={ca.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#0068ff]/10 px-2 py-0.5 text-xs font-semibold text-[#0068ff]">
                            {ca.lopHoc?.code || 'Lớp'}
                          </span>
                          <p className="font-semibold text-slate-900">
                            {ca.lopHoc?.name || 'Lớp học phần'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-[13px] text-slate-600 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={14} className="text-slate-400" />
                            {String(ca.gioBatDau).slice(0, 5)} – {String(ca.gioKetThuc).slice(0, 5)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={14} className="text-slate-400" />
                            Phòng {ca.maPhong || ca.lopHoc?.roomCode || '—'}
                            {ca.coSoDayHoc?.tenCoSo ? ` · ${ca.coSoDayHoc.tenCoSo}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {onMoDiemDanh && (
                          <button
                            type="button"
                            onClick={onMoDiemDanh}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff]/10 px-3 py-1.5 text-[13px] font-semibold text-[#0068ff] transition-colors hover:bg-[#0068ff]/15"
                          >
                            <Play size={13} /> Mở điểm danh
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleXoaLich(ca.id)}
                          title="Xóa ca dạy"
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Modal thêm lịch dạy */}
      {hienModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleTaoLich}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Thêm ca dạy hàng tuần</h2>

            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Lớp học phần *
              </label>
              <select
                required
                value={lopHocId}
                onChange={(e) => setLopHocId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">— Chọn lớp —</option>
                {danhSachLop.map((lop) => (
                  <option key={lop.id} value={lop.id}>
                    {lop.code} · {lop.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Thứ trong tuần *
                </label>
                <select
                  value={thuTrongTuan}
                  onChange={(e) => setThuTrongTuan(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {CAC_THU.map((t) => (
                    <option key={t.giaTri} value={t.giaTri}>
                      {t.nhan}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Phòng học
                </label>
                <input
                  type="text"
                  placeholder="VD: B2.04"
                  value={maPhong}
                  onChange={(e) => setMaPhong(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Giờ bắt đầu *
                </label>
                <input
                  required
                  type="time"
                  value={gioBatDau}
                  onChange={(e) => setGioBatDau(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Giờ kết thúc *
                </label>
                <input
                  required
                  type="time"
                  value={gioKetThuc}
                  onChange={(e) => setGioKetThuc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            {danhSachCoSo.length > 0 && (
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Cơ sở dạy học (điểm neo GPS)
                </label>
                <select
                  value={coSoId}
                  onChange={(e) => setCoSoId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Mặc định theo lớp học</option>
                  {danhSachCoSo.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      {cs.tenCoSo} ({cs.banKinhMacDinh} m)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setHienModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dangLuu}
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangLuu ? 'Đang lưu…' : 'Lưu lịch dạy'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
