import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Play, Plus, RotateCcw, XCircle } from 'lucide-react';
import apiClient from '../services/api';
import { MOCK_CLASSROOMS } from '../data/mockData';

interface TrangHocBuProps {
  isMockMode: boolean;
  onMoDiemDanh?: () => void;
}

type LocPhamVi = 'TAT_CA' | 'CA_LOP' | 'CA_NHAN';

function layNgayHomNayISO(): string {
  const vnNow = new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }),
  );
  const y = vnNow.getFullYear();
  const m = String(vnNow.getMonth() + 1).padStart(2, '0');
  const d = String(vnNow.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TrangHocBu: React.FC<TrangHocBuProps> = ({
  isMockMode,
  onMoDiemDanh,
}) => {
  const [danhSach, setDanhSach] = useState<any[]>([]);
  const [danhSachLop, setDanhSachLop] = useState<any[]>([]);
  const [danhSachCoSo, setDanhSachCoSo] = useState<any[]>([]);
  const [boLocPhamVi, setBoLocPhamVi] = useState<LocPhamVi>('TAT_CA');
  const [dangTai, setDangTai] = useState(false);
  const [hienModal, setHienModal] = useState(false);

  // Form state
  const [lopHocId, setLopHocId] = useState('');
  const [coSoId, setCoSoId] = useState('');
  const [phamVi, setPhamVi] = useState<'CA_LOP' | 'CA_NHAN'>('CA_LOP');
  const [maSinhVien, setMaSinhVien] = useState('');
  const [ngayHocBu, setNgayHocBu] = useState(layNgayHomNayISO());
  const [gioBatDau, setGioBatDau] = useState('14:00');
  const [gioKetThuc, setGioKetThuc] = useState('16:00');
  const [maPhong, setMaPhong] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [dangLuu, setDangLuu] = useState(false);

  const taiDuLieu = async () => {
    if (isMockMode) {
      setDanhSachLop(MOCK_CLASSROOMS);
      setLopHocId(MOCK_CLASSROOMS[0]?.id || '');
      return;
    }
    setDangTai(true);
    try {
      const [resBu, resLop, resCoSo] = await Promise.all([
        apiClient.get('/hoc-bu'),
        apiClient.get('/classrooms'),
        apiClient.get('/co-so-day-hoc'),
      ]);
      const dsBu = resBu.data.data || [];
      const dsLop = resLop.data.data || [];
      const dsCoSo = resCoSo.data.data || [];
      setDanhSach(dsBu);
      setDanhSachLop(dsLop);
      setDanhSachCoSo(dsCoSo);
      if (dsLop.length > 0 && !lopHocId) {
        setLopHocId(dsLop[0].id);
      }
    } catch {
      setDanhSach([]);
    } finally {
      setDangTai(false);
    }
  };

  useEffect(() => {
    taiDuLieu();
  }, [isMockMode]);

  const danhSachDaLoc = useMemo(() => {
    if (boLocPhamVi === 'TAT_CA') return danhSach;
    return danhSach.filter((item) => item.phamVi === boLocPhamVi);
  }, [danhSach, boLocPhamVi]);

  const handleTaoMoi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lopHocId) return;

    if (isMockMode) {
      const lop = danhSachLop.find((c) => c.id === lopHocId);
      setDanhSach((prev) => [
        {
          id: `mock-hb-${Date.now()}`,
          lopHocId,
          phamVi,
          maSinhVien: phamVi === 'CA_NHAN' ? maSinhVien.trim().toUpperCase() : null,
          ngayHocBu,
          gioBatDau: `${gioBatDau}:00`,
          gioKetThuc: `${gioKetThuc}:00`,
          maPhong: maPhong || lop?.roomCode || '',
          lyDo,
          trangThai: 'DA_LEN_LICH',
          lopHoc: lop,
        },
        ...prev,
      ]);
      setHienModal(false);
      setMaSinhVien('');
      setLyDo('');
      return;
    }

    setDangLuu(true);
    try {
      await apiClient.post('/hoc-bu', {
        lopHocId,
        coSoId: coSoId || undefined,
        phamVi,
        maSinhVien: phamVi === 'CA_NHAN' ? maSinhVien.trim() : undefined,
        ngayHocBu,
        gioBatDau,
        gioKetThuc,
        maPhong: maPhong.trim() || undefined,
        lyDo: lyDo.trim() || undefined,
      });
      setHienModal(false);
      setMaSinhVien('');
      setLyDo('');
      await taiDuLieu();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể tạo lịch học bù.');
    } finally {
      setDangLuu(false);
    }
  };

  const handleMoDiemDanh = async (buoi: any) => {
    if (isMockMode) {
      onMoDiemDanh?.();
      return;
    }
    try {
      await apiClient.post(`/hoc-bu/${buoi.id}/mo-diem-danh`);
      alert('Đã mở phiên điểm danh QR cho buổi học bù! Đang chuyển tới Màn chiếu QR.');
      onMoDiemDanh?.();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể mở phiên điểm danh học bù.');
    }
  };

  const handleHoanThanh = async (buoi: any) => {
    if (
      !window.confirm(
        buoi.phamVi === 'CA_NHAN'
          ? 'Xác nhận sinh viên đã hoàn thành buổi học bù (tự động chuyển buổi vắng gốc sang Có phép)?'
          : 'Xác nhận đánh dấu hoàn thành buổi học bù này?',
      )
    ) {
      return;
    }
    if (isMockMode) {
      setDanhSach((prev) =>
        prev.map((item) =>
          item.id === buoi.id ? { ...item, trangThai: 'HOAN_THANH' } : item,
        ),
      );
      return;
    }
    try {
      await apiClient.post(`/hoc-bu/${buoi.id}/hoan-thanh`);
      await taiDuLieu();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể xác nhận hoàn thành.');
    }
  };

  const handleHuy = async (buoi: any) => {
    if (!window.confirm('Xác nhận hủy buổi học bù này?')) return;
    if (isMockMode) {
      setDanhSach((prev) =>
        prev.map((item) =>
          item.id === buoi.id ? { ...item, trangThai: 'DA_HUY' } : item,
        ),
      );
      return;
    }
    try {
      await apiClient.delete(`/hoc-bu/${buoi.id}`);
      await taiDuLieu();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể hủy buổi học bù.');
    }
  };

  const renderBadgeTrangThai = (trangThai: string) => {
    if (trangThai === 'HOAN_THANH') {
      return (
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          Hoàn thành
        </span>
      );
    }
    if (trangThai === 'DA_HUY') {
      return (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
          Đã hủy
        </span>
      );
    }
    return (
      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
        Đã lên lịch
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Quản lý buổi học bù
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hỗ trợ học bù cả lớp (mở ca QR trực tiếp) và học bù cá nhân (tự động bù trạng thái vắng).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHienModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
        >
          <Plus size={16} /> Tạo buổi học bù
        </button>
      </div>

      {/* Bộ lọc phạm vi */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { ma: 'TAT_CA', nhan: `Tất cả (${danhSach.length})` },
            { ma: 'CA_LOP', nhan: 'Cả lớp' },
            { ma: 'CA_NHAN', nhan: 'Cá nhân' },
          ] as Array<{ ma: LocPhamVi; nhan: string }>
        ).map((tab) => (
          <button
            key={tab.ma}
            type="button"
            onClick={() => setBoLocPhamVi(tab.ma)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              boLocPhamVi === tab.ma
                ? 'bg-[#0068ff] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.nhan}
          </button>
        ))}
      </div>

      {dangTai ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Đang tải danh sách học bù…
        </div>
      ) : danhSachDaLoc.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
          <RotateCcw size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">
            Chưa có buổi học bù nào
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Bấm “Tạo buổi học bù” khi cần xếp lịch dạy bù cho cả lớp hoặc từng sinh viên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {danhSachDaLoc.map((buoi) => (
            <article
              key={buoi.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      buoi.phamVi === 'CA_LOP'
                        ? 'bg-[#0068ff]/10 text-[#0068ff]'
                        : 'bg-violet-50 text-violet-700'
                    }`}
                  >
                    {buoi.phamVi === 'CA_LOP' ? 'Học bù cả lớp' : 'Học bù cá nhân'}
                  </span>
                  {renderBadgeTrangThai(buoi.trangThai)}
                </div>

                <h2 className="text-base font-semibold text-slate-900">
                  {buoi.lopHoc?.code} · {buoi.lopHoc?.name || 'Lớp học phần'}
                </h2>

                {buoi.phamVi === 'CA_NHAN' && (
                  <p className="text-[13px] font-medium text-violet-700">
                    Sinh viên: {buoi.sinhVien?.fullName || 'Chưa liên kết'}{' '}
                    ({buoi.sinhVien?.studentCode || buoi.maSinhVien || '—'})
                  </p>
                )}

                <div className="space-y-1 text-[13px] text-slate-600 tabular-nums">
                  <p className="inline-flex items-center gap-1.5">
                    <Clock size={14} className="text-slate-400" />
                    Ngày {buoi.ngayHocBu} · {String(buoi.gioBatDau).slice(0, 5)} –{' '}
                    {String(buoi.gioKetThuc).slice(0, 5)}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin size={14} className="text-slate-400" />
                    Phòng {buoi.maPhong || buoi.lopHoc?.roomCode || '—'}
                    {buoi.coSoDayHoc?.tenCoSo ? ` · ${buoi.coSoDayHoc.tenCoSo}` : ''}
                  </p>
                </div>

                {buoi.lyDo && (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-600">
                    Lý do: {buoi.lyDo}
                  </p>
                )}
              </div>

              {buoi.trangThai === 'DA_LEN_LICH' && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  {buoi.phamVi === 'CA_LOP' && (
                    <button
                      type="button"
                      onClick={() => handleMoDiemDanh(buoi)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0068ff] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0052cc]"
                    >
                      <Play size={14} /> Mở ca QR
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleHoanThanh(buoi)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                  >
                    <CheckCircle2 size={14} /> Hoàn thành
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHuy(buoi)}
                    title="Hủy buổi học bù"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <XCircle size={16} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Modal tạo buổi học bù */}
      {hienModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleTaoMoi}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Tạo buổi học bù mới</h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPhamVi('CA_LOP')}
                className={`rounded-lg border py-2 text-sm font-semibold transition-colors ${
                  phamVi === 'CA_LOP'
                    ? 'border-[#0068ff] bg-[#0068ff]/10 text-[#0068ff]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Cả lớp
              </button>
              <button
                type="button"
                onClick={() => setPhamVi('CA_NHAN')}
                className={`rounded-lg border py-2 text-sm font-semibold transition-colors ${
                  phamVi === 'CA_NHAN'
                    ? 'border-[#0068ff] bg-[#0068ff]/10 text-[#0068ff]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Cá nhân
              </button>
            </div>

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

            {phamVi === 'CA_NHAN' && (
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  MSSV sinh viên học bù *
                </label>
                <input
                  required
                  type="text"
                  placeholder="VD: 2311061023"
                  value={maSinhVien}
                  onChange={(e) => setMaSinhVien(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Ngày học bù *
                </label>
                <input
                  required
                  type="date"
                  value={ngayHocBu}
                  onChange={(e) => setNgayHocBu(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Phòng học
                </label>
                <input
                  type="text"
                  placeholder="VD: C1.02"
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

            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Lý do / Ghi chú
              </label>
              <input
                type="text"
                placeholder="VD: Bù buổi nghỉ lễ 30/4"
                value={lyDo}
                onChange={(e) => setLyDo(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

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
                {dangLuu ? 'Đang lưu…' : 'Tạo buổi học bù'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
