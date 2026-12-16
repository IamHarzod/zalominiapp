import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import apiClient from '../services/api';
import { MOCK_CLASSROOMS } from '../data/mockData';

interface HocVienItem {
  ghiDanhId: string;
  sinhVienId: string | null;
  maSinhVien: string;
  hoTen: string;
  soDienThoai: string | null;
  daLienKetZalo: boolean;
  lopHocId: string;
  maLop: string;
  tenLop: string;
  aiRiskLevel: string;
}

interface TrangHocVienProps {
  isMockMode: boolean;
  onQuayLai: () => void;
}

export const TrangHocVien: React.FC<TrangHocVienProps> = ({
  isMockMode,
  onQuayLai,
}) => {
  const [danhSachLop, setDanhSachLop] = useState<any[]>([]);
  const [danhSachHocVien, setDanhSachHocVien] = useState<HocVienItem[]>([]);
  const [lopLoc, setLopLoc] = useState('');
  const [lienKetLoc, setLienKetLoc] = useState('');
  const [tuKhoa, setTuKhoa] = useState('');
  const [hienFormThem, setHienFormThem] = useState(false);

  const [lopChon, setLopChon] = useState('');
  const [maSinhVien, setMaSinhVien] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');

  // Modal chỉnh sửa học viên (đổi lớp học phần, sửa MSSV, họ tên, SĐT)
  const [dangSua, setDangSua] = useState<HocVienItem | null>(null);
  const [suaLopId, setSuaLopId] = useState('');
  const [suaMssv, setSuaMssv] = useState('');
  const [suaHoTen, setSuaHoTen] = useState('');
  const [suaSdt, setSuaSdt] = useState('');
  const [dangLuuSua, setDangLuuSua] = useState(false);

  // Tải danh sách lớp 1 lần khi mount / đổi chế độ mock (không fetch lại mỗi lần đổi bộ lọc học viên)
  useEffect(() => {
    if (isMockMode) {
      setDanhSachLop(MOCK_CLASSROOMS);
      setLopChon((prev) => prev || MOCK_CLASSROOMS[0]?.id || '');
      return;
    }
    apiClient
      .get('/classrooms')
      .then((lopRes) => {
        const dsLop = lopRes.data.data || [];
        setDanhSachLop(dsLop);
        if (dsLop.length > 0) {
          setLopChon((prev) => prev || dsLop[0].id);
        }
      })
      .catch(() => {});
  }, [isMockMode]);

  const taiDanhSachHocVien = useCallback(async () => {
    if (isMockMode) return;
    try {
      const hvRes = await apiClient.get('/hoc-vien', {
        params: {
          lopHocId: lopLoc || undefined,
          daLienKet: lienKetLoc || undefined,
        },
      });
      setDanhSachHocVien(hvRes.data.data || []);
    } catch {
      setDanhSachHocVien([]);
    }
  }, [isMockMode, lopLoc, lienKetLoc]);

  useEffect(() => {
    taiDanhSachHocVien();
  }, [taiDanhSachHocVien]);

  const xuLyThemHocVien = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lopChon || !maSinhVien.trim() || !hoTen.trim()) return;
    try {
      await apiClient.post('/hoc-vien/ghi-danh', {
        lopHocId: lopChon,
        maSinhVien: maSinhVien.trim(),
        hoTen: hoTen.trim(),
        soDienThoai: soDienThoai.trim() || undefined,
      });
      setMaSinhVien('');
      setHoTen('');
      setSoDienThoai('');
      setHienFormThem(false);
      await taiDanhSachHocVien();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể thêm học viên.');
    }
  };

  const moModalSua = (hv: HocVienItem) => {
    setDangSua(hv);
    setSuaLopId(hv.lopHocId);
    setSuaMssv(hv.maSinhVien);
    setSuaHoTen(hv.hoTen);
    setSuaSdt(hv.soDienThoai || '');
  };

  const xuLyLuuSua = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dangSua || !suaLopId || !suaMssv.trim() || !suaHoTen.trim()) return;
    setDangLuuSua(true);
    try {
      await apiClient.patch(`/hoc-vien/ghi-danh/${dangSua.ghiDanhId}`, {
        lopHocId: suaLopId,
        maSinhVien: suaMssv.trim(),
        hoTen: suaHoTen.trim(),
        soDienThoai: suaSdt.trim(),
      });
      setDangSua(null);
      await taiDanhSachHocVien();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể cập nhật thông tin học viên.');
    } finally {
      setDangLuuSua(false);
    }
  };

  const xuLyXoaGhiDanh = async (ghiDanhId: string) => {
    await apiClient.delete(`/hoc-vien/ghi-danh/${ghiDanhId}`);
    await taiDanhSachHocVien();
  };

  const xuLyMoKhoaThietBi = async (sinhVienId: string) => {
    try {
      await apiClient.patch(`/auth/admin/unlock-student/${sinhVienId}`);
      alert('Đã mở khóa thiết bị Zalo. Sinh viên có thể đăng nhập máy mới.');
      await taiDanhSachHocVien();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Mở khóa thiết bị thất bại.');
    }
  };

  const deferredTuKhoa = useDeferredValue(tuKhoa);

  const ketQuaLoc = useMemo(() => {
    const q = deferredTuKhoa.trim().toLowerCase();
    if (!q) return danhSachHocVien;
    return danhSachHocVien.filter(
      (hv) =>
        hv.maSinhVien.toLowerCase().includes(q) ||
        hv.hoTen.toLowerCase().includes(q) ||
        (hv.soDienThoai || '').toLowerCase().includes(q),
    );
  }, [danhSachHocVien, deferredTuKhoa]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onQuayLai}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Trang chủ
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
              Quản lý học viên ({ketQuaLoc.length})
            </h1>
            <p className="text-sm text-slate-600">
              Theo dõi trạng thái liên kết Zalo, thêm học viên trước khi mở app và mở khóa thiết bị.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setHienFormThem((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0052cc]"
        >
          <Plus size={16} aria-hidden="true" /> Thêm học viên
        </button>
      </div>

      {hienFormThem && (
        <form
          onSubmit={xuLyThemHocVien}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Lớp học phần *
            </label>
            <select
              value={lopChon}
              onChange={(e) => setLopChon(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {danhSachLop.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Mã số sinh viên (MSSV) *
            </label>
            <input
              type="text"
              required
              value={maSinhVien}
              onChange={(e) => setMaSinhVien(e.target.value)}
              placeholder="VD: 2311061023"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Họ và tên *
            </label>
            <input
              type="text"
              required
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              placeholder="VD: Nguyễn Văn A"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Số điện thoại
            </label>
            <input
              type="tel"
              value={soDienThoai}
              onChange={(e) => setSoDienThoai(e.target.value)}
              placeholder="VD: 0912345678"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setHienFormThem(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc]"
            >
              Lưu ghi danh
            </button>
          </div>
        </form>
      )}

      {/* Bộ lọc */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search
            size={16}
            aria-hidden="true"
            className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            placeholder="Tìm MSSV, họ tên, SĐT…"
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          value={lopLoc}
          onChange={(e) => setLopLoc(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Tất cả lớp học</option>
          {danhSachLop.map((l) => (
            <option key={l.id} value={l.id}>
              {l.code} — {l.name}
            </option>
          ))}
        </select>
        <select
          value={lienKetLoc}
          onChange={(e) => setLienKetLoc(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Tất cả trạng thái Zalo</option>
          <option value="true">Đã liên kết Zalo</option>
          <option value="false">Chưa mở Zalo (Import Excel)</option>
        </select>
      </div>

      {/* Bảng học viên */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[13px] font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">MSSV</th>
              <th className="px-4 py-3">Họ và tên</th>
              <th className="px-4 py-3">Lớp</th>
              <th className="px-4 py-3">Zalo</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ketQuaLoc.map((hv) => (
              <tr key={hv.ghiDanhId}>
                <td className="tabular-nums px-4 py-3 font-semibold text-slate-900">
                  {hv.maSinhVien}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{hv.hoTen}</p>
                  {hv.soDienThoai && (
                    <p className="tabular-nums text-[13px] text-slate-500">
                      {hv.soDienThoai}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-[13px] text-slate-600">
                  {hv.maLop}
                </td>
                <td className="px-4 py-3">
                  {hv.daLienKetZalo ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[13px] font-medium text-emerald-700">
                      <UserCheck size={13} aria-hidden="true" /> Đã liên kết
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[13px] font-medium text-amber-700">
                      <UserX size={13} aria-hidden="true" /> Chờ mở Zalo
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moModalSua(hv)}
                      title="Chỉnh sửa lớp học và MSSV"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    {hv.sinhVienId && (
                      <button
                        type="button"
                        onClick={() => xuLyMoKhoaThietBi(hv.sinhVienId!)}
                        title="Mở khóa thiết bị Zalo"
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <KeyRound size={14} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => xuLyXoaGhiDanh(hv.ghiDanhId)}
                      title="Xóa khỏi lớp"
                      className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-[13px] font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {ketQuaLoc.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  Chưa có học viên nào khớp điều kiện lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Modal chỉnh sửa học viên */}
      {dangSua && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={xuLyLuuSua}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Chỉnh sửa học viên
            </h2>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Lớp học phần *
              </label>
              <select
                required
                value={suaLopId}
                onChange={(e) => setSuaLopId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {danhSachLop.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.code} — {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Mã số sinh viên (MSSV) *
              </label>
              <input
                type="text"
                required
                value={suaMssv}
                onChange={(e) => setSuaMssv(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={suaHoTen}
                onChange={(e) => setSuaHoTen(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={suaSdt}
                onChange={(e) => setSuaSdt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDangSua(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dangLuuSua}
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangLuuSua ? 'Đang lưu…' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
