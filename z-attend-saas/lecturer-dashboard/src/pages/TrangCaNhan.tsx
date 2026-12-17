import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, KeyRound, Link2, LogOut, Save, ShieldCheck } from 'lucide-react';
import apiClient from '../services/api';
import { SearchableSelectDropdown } from '../components/searchable_select_dropdown';

interface TrangCaNhanProps {
  lecturer: any;
  isMockMode: boolean;
  onUpdated: (updatedUser: any) => void;
  onBack: () => void;
  onLogout: () => void;
}

export const TrangCaNhan: React.FC<TrangCaNhanProps> = ({
  lecturer,
  isMockMode,
  onUpdated,
  onBack,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(lecturer?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(lecturer?.phoneNumber || '');
  const [truongHocId, setTruongHocId] = useState(lecturer?.truongHocId || '');
  const [khoaBoMonId, setKhoaBoMonId] = useState(lecturer?.khoaBoMonId || '');
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [avatarUrl, setAvatarUrl] = useState(lecturer?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Đổi mật khẩu
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Liên kết Zalo tùy chọn
  const [zaloUserIdInput, setZaloUserIdInput] = useState(lecturer?.zaloUserId || '');
  const [savingZalo, setSavingZalo] = useState(false);
  const [zaloMsg, setZaloMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isMockMode) return;
    Promise.all([
      apiClient.get('/truong-hoc').catch(() => ({ data: { data: [] } })),
      apiClient.get('/auth/me').catch(() => ({ data: { data: null } })),
    ]).then(([resTruong, resProfile]) => {
      setDanhSachTruong(resTruong.data.data || []);
      const p = resProfile.data.data;
      if (p) {
        setTruongHocId(p.truongHocId || '');
        setKhoaBoMonId(p.khoaBoMonId || '');
        setZaloUserIdInput(p.zaloUserId || '');
      }
    });
  }, [isMockMode]);

  const danhSachKhoa = useMemo(() => {
    const truong = danhSachTruong.find((t) => t.id === truongHocId);
    return truong?.danhSachKhoa || [];
  }, [danhSachTruong, truongHocId]);

  const compressAvatar = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không thể đọc ảnh'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result || ''));
        img.onload = () => {
          const size = 320;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result || ''));
            return;
          }
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await compressAvatar(file);
      setAvatarUrl(base64);
    } catch {
      setMessage({ type: 'error', text: 'Không thể xử lý ảnh đại diện.' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      setMessage({ type: 'error', text: 'Họ và tên phải có ít nhất 2 ký tự.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      if (isMockMode) {
        onUpdated({
          ...lecturer,
          fullName: fullName.trim(),
          phoneNumber: phoneNumber.trim(),
          truongHocId: truongHocId || null,
          khoaBoMonId: khoaBoMonId || null,
          avatarUrl,
        });
        setMessage({ type: 'success', text: 'Đã lưu thay đổi (Chế độ Mock Preview).' });
        return;
      }

      const res = await apiClient.patch('/auth/profile', {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        truongHocId: truongHocId || undefined,
        khoaBoMonId: khoaBoMonId || undefined,
        avatarUrl,
      });
      onUpdated(res.data.data);
      setMessage({ type: 'success', text: 'Đã cập nhật thông tin giảng viên thành công!' });
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Cập nhật hồ sơ thất bại.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPassword !== confirmNewPassword) {
      setPassMsg({ type: 'error', text: 'Mật khẩu mới nhập lại không khớp.' });
      return;
    }
    setSavingPass(true);
    try {
      await apiClient.patch('/auth/change-password', {
        oldPassword,
        newPassword,
      });
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPassMsg({ type: 'success', text: 'Đổi mật khẩu thành công!' });
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setPassMsg({
        type: 'error',
        text: Array.isArray(msg) ? msg.join(', ') : msg || 'Không thể đổi mật khẩu.',
      });
    } finally {
      setSavingPass(false);
    }
  };

  const handleSaveZaloLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setZaloMsg(null);
    setSavingZalo(true);
    try {
      const res = await apiClient.patch('/auth/link-zalo', {
        zaloUserId: zaloUserIdInput.trim() || null,
      });
      if (res.data?.data) {
        onUpdated(res.data.data);
      }
      setZaloMsg({
        type: 'success',
        text: zaloUserIdInput.trim()
          ? 'Đã liên kết Zalo ID với tài khoản.'
          : 'Đã gỡ liên kết Zalo khỏi tài khoản.',
      });
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setZaloMsg({
        type: 'error',
        text: Array.isArray(msg) ? msg.join(', ') : msg || 'Không thể cập nhật liên kết Zalo.',
      });
    } finally {
      setSavingZalo(false);
    }
  };

  const initials = (fullName || 'GV')
    .trim()
    .split(/\s+/)
    .slice(-1)[0]
    ?.charAt(0)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Quay lại
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
              Thông tin cá nhân Giảng viên
            </h1>
            <p className="text-sm text-slate-500">
              Cập nhật ảnh đại diện, họ tên và đơn vị công tác hiển thị cho sinh viên.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
      >
        {/* Avatar */}
        <div className="flex items-center gap-5 border-b border-slate-100 pb-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            aria-label="Thay đổi ảnh đại diện"
            onClick={() => fileInputRef.current?.click()}
            className="group relative flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#0068ff]/20 bg-[#0068ff] text-2xl font-bold text-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                width={80}
                height={80}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Camera size={20} className="text-white" />
            </span>
          </button>
          <div>
            <p className="font-semibold text-slate-900">{fullName || 'Giảng viên'}</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <ShieldCheck size={14} /> Tài khoản Giảng viên đã xác thực
            </p>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tải ảnh đại diện mới
              </button>
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="lecturer-full-name"
              className="block text-sm font-medium text-slate-700"
            >
              Họ và tên (kèm học hàm / học vị)
            </label>
            <input
              id="lecturer-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: TS. Nguyễn Văn Giảng…"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus-visible:border-[#0068ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/20"
            />
          </div>

          <div>
            <label
              htmlFor="lecturer-phone"
              className="block text-sm font-medium text-slate-700"
            >
              Số điện thoại liên hệ
            </label>
            <input
              id="lecturer-phone"
              name="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="VD: 0909000111…"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 transition-colors focus-visible:border-[#0068ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/20"
            />
          </div>

          <div>
            <label
              htmlFor="lecturer-school"
              className="block text-sm font-medium text-slate-700"
            >
              Trường công tác mặc định
            </label>
            <SearchableSelectDropdown
              id="lecturer-school"
              className="mt-1.5"
              value={truongHocId}
              placeholder="— Chọn Trường đại học —"
              options={[
                { value: '', label: '— Chọn Trường đại học —' },
                ...danhSachTruong.map((t) => ({
                  value: t.id,
                  label: t.tenTruong,
                  subLabel: t.maTruong,
                })),
              ]}
              onChange={(val) => {
                setTruongHocId(val);
                setKhoaBoMonId('');
              }}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="lecturer-faculty"
              className="block text-sm font-medium text-slate-700"
            >
              Khoa / Bộ môn
            </label>
            <SearchableSelectDropdown
              id="lecturer-faculty"
              className="mt-1.5"
              value={khoaBoMonId}
              disabled={!truongHocId}
              placeholder="— Chọn Khoa / Bộ môn —"
              options={[
                { value: '', label: '— Chọn Khoa / Bộ môn —' },
                ...danhSachKhoa.map((k: any) => ({
                  value: k.id,
                  label: k.tenKhoa,
                  subLabel: k.maKhoa,
                })),
              ]}
              onChange={(val) => setKhoaBoMonId(val)}
            />
          </div>
        </div>

        {message && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          {confirmLogout ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                Xác nhận đăng xuất
              </button>
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <LogOut size={16} aria-hidden="true" /> Đăng xuất
            </button>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0068ff] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <Save size={16} aria-hidden="true" /> {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>

      {/* Bảo mật: Đổi mật khẩu */}
      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <KeyRound size={18} className="text-[#0068ff]" />
          <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[13px] font-medium text-slate-700">
              Mật khẩu hiện tại *
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-slate-700">
              Mật khẩu mới *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="≥ 6 ký tự"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-slate-700">
              Nhập lại mật khẩu mới *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
            />
          </div>
        </div>

        {passMsg && (
          <div
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${
              passMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {passMsg.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPass}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            {savingPass ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
          </button>
        </div>
      </form>

      {/* Liên kết Zalo tùy chọn */}
      <form
        onSubmit={handleSaveZaloLink}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 size={18} className="text-[#0068ff]" />
            <h2 className="text-base font-bold text-slate-900">
              Liên kết tài khoản Zalo (tùy chọn)
            </h2>
          </div>
          {lecturer?.zaloUserId && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              Đã liên kết
            </span>
          )}
        </div>
        <p className="text-[13px] text-slate-500">
          Không bắt buộc. Bạn có thể gắn Zalo User ID để chuẩn bị cho tính năng nhận thông báo hoặc đăng nhập nhanh bằng Zalo sau này. Để trống để gỡ liên kết.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={zaloUserIdInput}
            onChange={(e) => setZaloUserIdInput(e.target.value)}
            placeholder="Nhập Zalo User ID (để trống nếu chưa liên kết)"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0068ff] focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingZalo}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            {savingZalo ? 'Đang lưu…' : 'Lưu liên kết'}
          </button>
        </div>

        {zaloMsg && (
          <div
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${
              zaloMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {zaloMsg.text}
          </div>
        )}
      </form>
    </div>
  );
};
