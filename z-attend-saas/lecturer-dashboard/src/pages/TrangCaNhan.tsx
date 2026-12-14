import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, Lock, LogOut, Save, ShieldCheck } from 'lucide-react';
import apiClient from '../services/api';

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
  const [daCoLopHoc, setDaCoLopHoc] = useState(Boolean(lecturer?.daCoLopHoc));
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [avatarUrl, setAvatarUrl] = useState(lecturer?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isMockMode) return;
    Promise.all([
      apiClient.get('/truong-hoc').catch(() => ({ data: { data: [] } })),
      apiClient.get('/auth/profile').catch(() => ({ data: { data: null } })),
    ]).then(([resTruong, resProfile]) => {
      setDanhSachTruong(resTruong.data.data || []);
      const p = resProfile.data.data;
      if (p) {
        setTruongHocId(p.truongHocId || '');
        setKhoaBoMonId(p.khoaBoMonId || '');
        setDaCoLopHoc(Boolean(p.daCoLopHoc));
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
              className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
            >
              Trường công tác
              {daCoLopHoc && (
                <span className="inline-flex items-center gap-0.5 text-xs font-normal text-slate-400">
                  <Lock size={12} /> Đã khóa vì đã có lớp
                </span>
              )}
            </label>
            <select
              id="lecturer-school"
              value={truongHocId}
              disabled={daCoLopHoc}
              onChange={(e) => {
                setTruongHocId(e.target.value);
                setKhoaBoMonId('');
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus-visible:border-[#0068ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/20 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">— Chọn Trường đại học —</option>
              {danhSachTruong.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tenTruong}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="lecturer-faculty"
              className="block text-sm font-medium text-slate-700"
            >
              Khoa / Bộ môn
            </label>
            <select
              id="lecturer-faculty"
              value={khoaBoMonId}
              disabled={!truongHocId}
              onChange={(e) => setKhoaBoMonId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus-visible:border-[#0068ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/20 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="">— Chọn Khoa / Bộ môn —</option>
              {danhSachKhoa.map((k: any) => (
                <option key={k.id} value={k.id}>
                  {k.tenKhoa}
                </option>
              ))}
            </select>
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
    </div>
  );
};
