import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Unlock,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import apiClient from '../services/api';

interface GiangVienItem {
  id: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  zaloUserId: string | null;
  lecturerCode: string | null;
  verificationNote: string | null;
  role: 'LECTURER' | 'ADMIN';
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED';
  tenTruong: string | null;
  tenKhoa: string | null;
  soLopHoc: number;
  createdAt: string;
}

interface TrangQuanLyGiangVienProps {
  currentUserId?: string;
}

export const TrangQuanLyGiangVien: React.FC<TrangQuanLyGiangVienProps> = ({
  currentUserId,
}) => {
  const [danhSach, setDanhSach] = useState<GiangVienItem[]>([]);
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [danhSachKhoa, setDanhSachKhoa] = useState<any[]>([]);
  const [dangTai, setDangTai] = useState(false);
  const [boLocTrangThai, setBoLocTrangThai] = useState<
    'ALL' | 'PENDING' | 'ACTIVE' | 'SUSPENDED'
  >('ALL');
  const [tuKhoa, setTuKhoa] = useState('');

  // Modal tạo tài khoản giảng viên mới
  const [hienModalTao, setHienModalTao] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [lecturerCode, setLecturerCode] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'LECTURER' | 'ADMIN'>('LECTURER');
  const [truongHocId, setTruongHocId] = useState('');
  const [khoaBoMonId, setKhoaBoMonId] = useState('');
  const [dangLuu, setDangLuu] = useState(false);

  // Modal cấp lại mật khẩu tạm
  const [targetReset, setTargetReset] = useState<GiangVienItem | null>(null);
  const [matKhauMoi, setMatKhauMoi] = useState('');
  const [dangReset, setDangReset] = useState(false);

  const taiDuLieu = async () => {
    setDangTai(true);
    try {
      const [resGv, resTruong] = await Promise.all([
        apiClient.get('/auth/admin/lecturers'),
        apiClient.get('/truong-hoc').catch(() => ({ data: { data: [] } })),
      ]);
      setDanhSach(resGv.data?.data || []);
      setDanhSachTruong(resTruong.data?.data || []);
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
          'Không thể tải danh sách giảng viên (cần quyền Quản trị viên).',
      );
    } finally {
      setDangTai(false);
    }
  };

  useEffect(() => {
    void taiDuLieu();
  }, []);

  useEffect(() => {
    if (!truongHocId) {
      setDanhSachKhoa([]);
      setKhoaBoMonId('');
      return;
    }
    apiClient
      .get(`/truong-hoc/${truongHocId}/khoa-bo-mon`)
      .then((res) => setDanhSachKhoa(res.data?.data || []))
      .catch(() => setDanhSachKhoa([]));
  }, [truongHocId]);

  const thongKe = useMemo(() => {
    let choDuyet = 0;
    let dangHoatDong = 0;
    let tamKhoa = 0;
    for (const gv of danhSach) {
      if (gv.status === 'PENDING') choDuyet++;
      else if (gv.status === 'ACTIVE') dangHoatDong++;
      else if (gv.status === 'SUSPENDED') tamKhoa++;
    }
    return {
      tong: danhSach.length,
      choDuyet,
      dangHoatDong,
      tamKhoa,
    };
  }, [danhSach]);

  const danhSachLoc = useMemo(() => {
    const q = tuKhoa.trim().toLowerCase();
    return danhSach.filter((gv) => {
      if (boLocTrangThai !== 'ALL' && gv.status !== boLocTrangThai) {
        return false;
      }
      if (!q) return true;
      return (
        gv.fullName.toLowerCase().includes(q) ||
        (gv.email || '').toLowerCase().includes(q) ||
        (gv.phoneNumber || '').toLowerCase().includes(q) ||
        (gv.lecturerCode || '').toLowerCase().includes(q) ||
        (gv.tenTruong || '').toLowerCase().includes(q)
      );
    });
  }, [danhSach, boLocTrangThai, tuKhoa]);

  const handleTaoGiangVien = async (e: React.FormEvent) => {
    e.preventDefault();
    setDangLuu(true);
    try {
      await apiClient.post('/auth/admin/lecturers', {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        lecturerCode: lecturerCode.trim() || undefined,
        password,
        role,
        truongHocId: truongHocId || undefined,
        khoaBoMonId: khoaBoMonId || undefined,
      });
      setHienModalTao(false);
      setFullName('');
      setEmail('');
      setPhoneNumber('');
      setLecturerCode('');
      setPassword('');
      setRole('LECTURER');
      setTruongHocId('');
      setKhoaBoMonId('');
      await taiDuLieu();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      alert(Array.isArray(msg) ? msg.join(', ') : msg || 'Không thể tạo tài khoản.');
    } finally {
      setDangLuu(false);
    }
  };

  const handleDoiTrangThai = async (
    gv: GiangVienItem,
    statusMoi: 'ACTIVE' | 'SUSPENDED',
  ) => {
    const nhan =
      statusMoi === 'ACTIVE'
        ? `Phê duyệt và kích hoạt tài khoản ${gv.fullName}?`
        : `Tạm khóa tài khoản ${gv.fullName}?`;
    if (!window.confirm(nhan)) return;

    try {
      await apiClient.patch(`/auth/admin/lecturers/${gv.id}/status`, {
        status: statusMoi,
      });
      await taiDuLieu();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể cập nhật trạng thái.');
    }
  };

  const handleDatLaiMatKhau = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetReset || matKhauMoi.length < 6) return;
    setDangReset(true);
    try {
      await apiClient.patch(
        `/auth/admin/lecturers/${targetReset.id}/reset-password`,
        { newPassword: matKhauMoi },
      );
      alert(`Đã cấp lại mật khẩu tạm mới cho ${targetReset.fullName}.`);
      setTargetReset(null);
      setMatKhauMoi('');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể cấp lại mật khẩu.');
    } finally {
      setDangReset(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề & nút tạo */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Quản lý Giảng viên & Phê duyệt tài khoản
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Đối chiếu hồ sơ đăng ký mới, phê duyệt, tạo tài khoản trực tiếp và cấp lại mật khẩu tạm.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHienModalTao(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
        >
          <Plus size={16} /> Tạo tài khoản Giảng viên
        </button>
      </div>

      {/* Thống kê nhanh */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[13px] font-medium">Tổng tài khoản</span>
            <Users size={16} />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {thongKe.tong}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-[13px] font-medium">Chờ phê duyệt</span>
            <UserCheck size={16} />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-800 tabular-nums">
            {thongKe.choDuyet}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[13px] font-medium">Đang hoạt động</span>
            <CheckCircle2 size={16} />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {thongKe.dangHoatDong}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[13px] font-medium">Đang tạm khóa</span>
            <UserX size={16} />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-700 tabular-nums">
            {thongKe.tamKhoa}
          </p>
        </div>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: 'ALL', nhan: `Tất cả (${thongKe.tong})` },
              { id: 'PENDING', nhan: `Chờ duyệt (${thongKe.choDuyet})` },
              { id: 'ACTIVE', nhan: `Hoạt động (${thongKe.dangHoatDong})` },
              { id: 'SUSPENDED', nhan: `Tạm khóa (${thongKe.tamKhoa})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBoLocTrangThai(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                boLocTrangThai === tab.id
                  ? 'bg-[#0068ff] text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {tab.nhan}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            placeholder="Tìm tên, email, SĐT, mã GV…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0068ff] focus:outline-none"
          />
        </div>
      </div>

      {/* Bảng danh sách */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {dangTai ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Đang tải danh sách tài khoản…
          </div>
        ) : danhSachLoc.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Không có tài khoản nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[13px] font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">Giảng viên & Xác minh</th>
                  <th className="px-4 py-3">Liên hệ</th>
                  <th className="px-4 py-3">Đơn vị công tác</th>
                  <th className="px-4 py-3 text-center">Lớp</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {danhSachLoc.map((gv) => {
                  const laBanThan = gv.id === currentUserId;
                  return (
                    <tr key={gv.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {gv.fullName}
                          </span>
                          {gv.role === 'ADMIN' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                              <ShieldCheck size={12} /> Admin
                            </span>
                          )}
                          {laBanThan && (
                            <span className="text-[11px] text-slate-400">
                              (Bạn)
                            </span>
                          )}
                        </div>
                        {(gv.lecturerCode || gv.verificationNote) && (
                          <div className="mt-0.5 text-xs text-slate-500">
                            {gv.lecturerCode && (
                              <span className="font-medium text-slate-700">
                                Mã GV: {gv.lecturerCode}
                              </span>
                            )}
                            {gv.lecturerCode && gv.verificationNote ? ' · ' : ''}
                            {gv.verificationNote}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-slate-600">
                        <div>{gv.email || '—'}</div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          {gv.phoneNumber || '—'}
                          {gv.zaloUserId ? ' · Đã nối Zalo' : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-slate-600">
                        <div className="max-w-[240px] truncate">
                          {gv.tenTruong || 'Chưa gắn trường'}
                        </div>
                        {gv.tenKhoa && (
                          <div className="max-w-[240px] truncate text-xs text-slate-400">
                            {gv.tenKhoa}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700 tabular-nums">
                        {gv.soLopHoc}
                      </td>
                      <td className="px-4 py-3.5">
                        {gv.status === 'ACTIVE' && (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Hoạt động
                          </span>
                        )}
                        {gv.status === 'PENDING' && (
                          <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            Chờ duyệt
                          </span>
                        )}
                        {gv.status === 'SUSPENDED' && (
                          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                            Tạm khóa
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {gv.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleDoiTrangThai(gv, 'ACTIVE')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                            >
                              <CheckCircle2 size={13} /> Duyệt
                            </button>
                          )}
                          {gv.status === 'SUSPENDED' && (
                            <button
                              type="button"
                              onClick={() => handleDoiTrangThai(gv, 'ACTIVE')}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                            >
                              <Unlock size={13} /> Mở khóa
                            </button>
                          )}
                          {gv.status === 'ACTIVE' && !laBanThan && (
                            <button
                              type="button"
                              onClick={() => handleDoiTrangThai(gv, 'SUSPENDED')}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                            >
                              <Lock size={13} /> Khóa
                            </button>
                          )}
                          <button
                            type="button"
                            title="Cấp lại mật khẩu tạm"
                            onClick={() => {
                              setTargetReset(gv);
                              setMatKhauMoi('');
                            }}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
                          >
                            <KeyRound size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal tạo tài khoản Giảng viên */}
      {hienModalTao && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => !dangLuu && setHienModalTao(false)}
        >
          <form
            onSubmit={handleTaoGiangVien}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Tạo tài khoản Giảng viên mới
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: TS. Lê Hoàng Nam"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Mã giảng viên
                </label>
                <input
                  type="text"
                  value={lecturerCode}
                  onChange={(e) => setLecturerCode(e.target.value)}
                  placeholder="VD: GV-CNTT-042"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nam.le@truong.edu.vn"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Số điện thoại *
                </label>
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="09xxxxxxxx"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Mật khẩu ban đầu *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Vai trò *
                </label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as 'LECTURER' | 'ADMIN')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="LECTURER">Giảng viên</option>
                  <option value="ADMIN">Quản trị viên (Admin)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Trường công tác
              </label>
              <select
                value={truongHocId}
                onChange={(e) => setTruongHocId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">— Chọn trường (tùy chọn) —</option>
                {danhSachTruong.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tenTruong} ({t.maTruong})
                  </option>
                ))}
              </select>
            </div>

            {danhSachKhoa.length > 0 && (
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Khoa / Bộ môn
                </label>
                <select
                  value={khoaBoMonId}
                  onChange={(e) => setKhoaBoMonId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">— Chọn khoa / bộ môn —</option>
                  {danhSachKhoa.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.tenKhoa}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={dangLuu}
                onClick={() => setHienModalTao(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dangLuu}
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangLuu ? 'Đang tạo…' : 'Tạo & Kích hoạt'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal cấp lại mật khẩu tạm */}
      {targetReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => !dangReset && setTargetReset(null)}
        >
          <form
            onSubmit={handleDatLaiMatKhau}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Cấp lại mật khẩu tạm
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {targetReset.fullName} (
                {targetReset.email || targetReset.phoneNumber})
              </p>
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Mật khẩu tạm mới *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={matKhauMoi}
                onChange={(e) => setMatKhauMoi(e.target.value)}
                placeholder="Nhập mật khẩu mới (≥ 6 ký tự)"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={dangReset}
                onClick={() => setTargetReset(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dangReset}
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangReset ? 'Đang lưu…' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
