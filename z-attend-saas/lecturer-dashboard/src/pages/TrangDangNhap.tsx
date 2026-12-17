import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import apiClient from '../services/api';

interface TrangDangNhapProps {
  onLoginSuccess: (payload: { accessToken: string; user: any }) => void;
}

export const TrangDangNhap: React.FC<TrangDangNhapProps> = ({
  onLoginSuccess,
}) => {
  const [cheDo, setCheDo] = useState<'login' | 'register'>('login');

  // Form đăng nhập
  const [taiKhoan, setTaiKhoan] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [hienMatKhau, setHienMatKhau] = useState(false);

  // Form đăng ký giảng viên
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [lecturerCode, setLecturerCode] = useState('');
  const [verificationNote, setVerificationNote] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [truongHocId, setTruongHocId] = useState('');
  const [khoaBoMonId, setKhoaBoMonId] = useState('');
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [danhSachKhoa, setDanhSachKhoa] = useState<any[]>([]);

  const [dangXuLy, setDangXuLy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBaoThanhCong, setThongBaoThanhCong] = useState<string | null>(null);

  useEffect(() => {
    if (cheDo !== 'register' || danhSachTruong.length > 0) return;
    apiClient
      .get('/truong-hoc')
      .then((res) => setDanhSachTruong(res.data?.data || []))
      .catch(() => {});
  }, [cheDo, danhSachTruong.length]);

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

  const handleDangNhap = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoi(null);
    setThongBaoThanhCong(null);

    if (!taiKhoan.trim() || !matKhau) {
      setLoi('Vui lòng nhập đầy đủ Email / Số điện thoại và mật khẩu.');
      return;
    }

    setDangXuLy(true);
    try {
      const res = await apiClient.post('/auth/lecturer/login', {
        taiKhoan: taiKhoan.trim(),
        matKhau,
      });
      const data = res.data?.data;
      if (data?.accessToken && data?.user) {
        localStorage.setItem('lecturer_token', data.accessToken);
        onLoginSuccess({ accessToken: data.accessToken, user: data.user });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setLoi(
        Array.isArray(msg)
          ? msg.join(', ')
          : msg || 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
      );
    } finally {
      setDangXuLy(false);
    }
  };

  const handleDangKy = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoi(null);
    setThongBaoThanhCong(null);

    if (password !== confirmPassword) {
      setLoi('Mật khẩu xác nhận không khớp.');
      return;
    }

    setDangXuLy(true);
    try {
      const res = await apiClient.post('/auth/lecturer/register', {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
        truongHocId: truongHocId || undefined,
        khoaBoMonId: khoaBoMonId || undefined,
        lecturerCode: lecturerCode.trim() || undefined,
        verificationNote: verificationNote.trim() || undefined,
      });
      setThongBaoThanhCong(
        res.data?.data?.message ||
          'Đăng ký thành công! Hồ sơ của bạn đang chờ Quản trị viên xác minh và phê duyệt.',
      );
      setTaiKhoan(email.trim());
      setMatKhau('');
      setFullName('');
      setEmail('');
      setPhoneNumber('');
      setLecturerCode('');
      setVerificationNote('');
      setPassword('');
      setConfirmPassword('');
      setCheDo('login');
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setLoi(
        Array.isArray(msg)
          ? msg.join(', ')
          : msg || 'Không thể đăng ký tài khoản. Vui lòng kiểm tra thông tin.',
      );
    } finally {
      setDangXuLy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f6f7f9] px-4 py-8 text-slate-900">
      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center">
        {/* Thương hiệu */}
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0068ff] text-lg font-extrabold text-white shadow-sm">
            Z
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
              Z-Attend Portal
            </h1>
            <p className="text-xs text-slate-500">
              Cổng quản lý điểm danh dành cho Giảng viên & Quản trị viên
            </p>
          </div>
        </div>

        {/* Khung chính */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setCheDo('login');
                setLoi(null);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                cheDo === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setCheDo('register');
                setLoi(null);
                setThongBaoThanhCong(null);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                cheDo === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng ký Giảng viên
            </button>
          </div>

          {thongBaoThanhCong && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              <CheckCircle2
                size={18}
                className="mt-0.5 flex-shrink-0 text-emerald-600"
              />
              <span>{thongBaoThanhCong}</span>
            </div>
          )}

          {loi && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <AlertCircle
                size={18}
                className="mt-0.5 flex-shrink-0 text-rose-600"
              />
              <span>{loi}</span>
            </div>
          )}

          {cheDo === 'login' ? (
            <form onSubmit={handleDangNhap} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-slate-700">
                  Email hoặc Số điện thoại
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={taiKhoan}
                    onChange={(e) => setTaiKhoan(e.target.value)}
                    placeholder="VD: giangvien@truong.edu.vn hoặc 0909..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition-colors focus:border-[#0068ff] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-700">
                  Mật khẩu
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={hienMatKhau ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={matKhau}
                    onChange={(e) => setMatKhau(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 transition-colors focus:border-[#0068ff] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setHienMatKhau((prev) => !prev)}
                    aria-label={hienMatKhau ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {hienMatKhau ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={dangXuLy}
                className="w-full rounded-xl bg-[#0068ff] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangXuLy ? 'Đang xác thực…' : 'Đăng nhập'}
              </button>

              <p className="text-center text-xs text-slate-500">
                Quên mật khẩu? Liên hệ Quản trị viên để được cấp lại mật khẩu tạm.
              </p>
            </form>
          ) : (
            <form onSubmit={handleDangKy} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-medium text-slate-700">
                  Họ và tên giảng viên *
                </label>
                <div className="relative mt-1">
                  <User
                    size={16}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="VD: ThS. Trần Minh Khoa"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm focus:border-[#0068ff] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Email công tác *
                  </label>
                  <div className="relative mt-1">
                    <Mail
                      size={15}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ten@truong.edu.vn"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0068ff] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Số điện thoại *
                  </label>
                  <div className="relative mt-1">
                    <Phone
                      size={15}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="09xxxxxxxx"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0068ff] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-700">
                  Trường công tác *
                </label>
                <select
                  required
                  value={truongHocId}
                  onChange={(e) => setTruongHocId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
                >
                  <option value="">— Chọn trường đại học —</option>
                  {danhSachTruong.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tenTruong} ({t.maTruong})
                    </option>
                  ))}
                </select>
              </div>

              {danhSachKhoa.length > 0 && (
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Khoa / Bộ môn
                  </label>
                  <select
                    value={khoaBoMonId}
                    onChange={(e) => setKhoaBoMonId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Mã giảng viên / Cán bộ
                  </label>
                  <div className="relative mt-1">
                    <BadgeCheck
                      size={15}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={lecturerCode}
                      onChange={(e) => setLecturerCode(e.target.value)}
                      placeholder="VD: GV-CNTT-042"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0068ff] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Ghi chú xác minh
                  </label>
                  <input
                    type="text"
                    value={verificationNote}
                    onChange={(e) => setVerificationNote(e.target.value)}
                    placeholder="Bộ môn / chức vụ…"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Mật khẩu *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-700">
                    Nhập lại mật khẩu *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
                  />
                </div>
              </div>

              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                Hồ sơ đăng ký sẽ ở trạng thái <strong>Chờ duyệt</strong>. Quản trị viên sẽ đối chiếu Mã giảng viên & Trường công tác trước khi kích hoạt tài khoản.
              </p>

              <button
                type="submit"
                disabled={dangXuLy}
                className="w-full rounded-xl bg-[#0068ff] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangXuLy ? 'Đang gửi hồ sơ…' : 'Gửi đăng ký tài khoản'}
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-slate-400">
        Z-Attend © {new Date().getFullYear()} · Cổng thông tin Giảng viên & Quản trị hệ thống
      </p>
    </div>
  );
};
