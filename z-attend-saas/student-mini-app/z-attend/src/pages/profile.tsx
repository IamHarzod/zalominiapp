import React, { useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Header,
  Icon,
  Input,
  Modal,
  Page,
  Text,
  useSnackbar,
} from 'zmp-ui';
import { useAtom, useSetAtom } from 'jotai';
import {
  accessTokenAtom,
  activeTabAtom,
  myClassesAtom,
  userAtom,
} from '@/state/auth.state';
import apiService from '@/services/api.service';

export default function ProfilePage() {
  const [user, setUser] = useAtom(userAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);
  const setActiveTab = useSetAtom(activeTabAtom);
  const setMyClasses = useSetAtom(myClassesAtom);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [schoolName, setSchoolName] = useState(user?.schoolName || '');
  const [administrativeClass, setAdministrativeClass] = useState(
    user?.administrativeClass || '',
  );
  const [cohort, setCohort] = useState(user?.cohort || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [fullNameError, setFullNameError] = useState('');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { openSnackbar } = useSnackbar();

  if (!user) return null;

  // Nén ảnh đại diện 320x320 JPEG Base64 để tải cực nhanh
  const compressAvatar = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được ảnh'));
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
      openSnackbar({
        text: 'Không thể xử lý ảnh đại diện. Vui lòng thử ảnh khác.',
        type: 'error',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setFullNameError('Họ và tên phải có ít nhất 2 ký tự.');
      openSnackbar({
        text: 'Họ và tên phải có ít nhất 2 ký tự.',
        type: 'warning',
      });
      return;
    }

    setFullNameError('');

    setSaving(true);
    try {
      const res = await apiService.patch('/auth/profile', {
        fullName: fullName.trim(),
        schoolName: schoolName.trim(),
        administrativeClass: administrativeClass.trim(),
        cohort: cohort.trim(),
        avatarUrl,
      });
      setUser(res.data.data);
      openSnackbar({
        text: 'Đã cập nhật thông tin cá nhân thành công!',
        type: 'success',
      });
      setActiveTab('home');
    } catch (err: any) {
      openSnackbar({
        text: err?.response?.data?.message || 'Cập nhật hồ sơ thất bại.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('zattend_access_token');
    setAccessToken(null);
    setUser(null);
    setMyClasses([]);
    setActiveTab('home');
    openSnackbar({
      text: 'Đã đăng xuất tài khoản.',
      type: 'info',
    });
  };

  return (
    <Page className="bg-[#f8fafc] pb-12">
      <Header
        title="Thông tin cá nhân"
        showBackIcon
        onBackClick={() => setActiveTab('home')}
        className="zaui-header-white"
      />

      <Box
        className="space-y-4"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}
      >
        {/* Khu vực đổi ảnh đại diện full-bleed */}
        <Box className="flex flex-col items-center border-b border-slate-200 bg-white px-4 py-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            aria-label="Chọn ảnh đại diện mới"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            aria-label="Thay đổi ảnh đại diện"
            onClick={() => fileInputRef.current?.click()}
            className="relative rounded-full transition-opacity hover:opacity-90 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
          >
            <Avatar
              src={avatarUrl || undefined}
              size={84}
              className="border-4 border-[#0068ff]/15 bg-[#0068ff] text-2xl font-bold text-white"
            >
              {fullName?.charAt(0) || 'SV'}
            </Avatar>
            <span
              aria-hidden="true"
              className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0068ff] text-white"
            >
              <Icon icon="zi-camera" size={14} />
            </span>
          </button>
          <Text className="mt-2.5 text-[13px] font-medium text-[#0068ff]">
            Chạm vào ảnh để thay đổi ảnh đại diện
          </Text>
        </Box>

        {/* Thông tin được phép chỉnh sửa */}
        <Box className="space-y-3 border-y border-slate-200 bg-white p-4">
          <Text.Title
            size="small"
            className="font-semibold tracking-[-0.01em] text-slate-900"
          >
            Thông tin học tập
          </Text.Title>

          <Box>
            <Input
              label="Họ và tên"
              name="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (e.target.value.trim().length >= 2) setFullNameError('');
              }}
              placeholder="Nhập họ và tên đầy đủ…"
            />
            {fullNameError && (
              <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                {fullNameError}
              </Text>
            )}
          </Box>
          <Input
            label="Trường Đại học / Cao đẳng"
            name="schoolName"
            autoComplete="organization"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="VD: ĐH Công nghệ TP.HCM (HUTECH)…"
          />
          <Box className="grid grid-cols-2 gap-3">
            <Input
              label="Lớp hành chính"
              name="administrativeClass"
              autoComplete="off"
              spellCheck={false}
              value={administrativeClass}
              onChange={(e) => setAdministrativeClass(e.target.value)}
              placeholder="VD: 23DTHA1…"
            />
            <Input
              label="Khóa học"
              name="cohort"
              autoComplete="off"
              spellCheck={false}
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
              placeholder="VD: K23…"
            />
          </Box>

          <Button
            fullWidth
            size="large"
            loading={saving}
            onClick={handleSave}
            className="zattend-pressable mt-2 h-12 rounded-xl bg-[#0068ff] text-sm font-semibold text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
          >
            Lưu thay đổi
          </Button>
        </Box>

        {/* Thông tin định danh khóa cứng */}
        <Box className="border-y border-slate-200 bg-white">
          <Box className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <Text.Title
              size="small"
              className="font-semibold tracking-[-0.01em] text-slate-900"
            >
              Định danh chống điểm danh hộ
            </Text.Title>
            <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-[13px] font-semibold text-emerald-700">
              Đã khóa cứng
            </span>
          </Box>

          <Box className="divide-y divide-slate-100 px-4">
            <Box className="flex items-center justify-between py-3 text-sm">
              <span className="text-slate-600">Mã số sinh viên</span>
              <span
                translate="no"
                className="tabular-nums font-semibold text-slate-900"
              >
                {user.studentCode}
              </span>
            </Box>
            <Box className="flex items-center justify-between py-3 text-sm">
              <span className="text-slate-600">Số điện thoại</span>
              <span
                translate="no"
                className="tabular-nums font-semibold text-slate-900"
              >
                {user.phoneNumber || 'Chưa cập nhật'}
              </span>
            </Box>
          </Box>

          <Box className="border-t border-slate-100 bg-slate-50/70 px-4 py-3">
            <Text className="text-[13px] leading-relaxed text-slate-500">
              MSSV, SĐT và Zalo ID được khóa cố định để đảm bảo minh bạch điểm
              danh. Liên hệ giảng viên nếu cần mở khóa thiết bị.
            </Text>
          </Box>
        </Box>

        {/* Nút Đăng xuất (có Modal xác nhận) */}
        <Box className="px-4">
          <Button
            fullWidth
            variant="secondary"
            type="danger"
            onClick={() => setShowLogoutModal(true)}
            className="h-11 rounded-xl text-sm font-semibold"
          >
            Đăng xuất tài khoản
          </Button>
        </Box>
      </Box>

      <Modal
        visible={showLogoutModal}
        title="Đăng xuất tài khoản"
        description="Bạn có chắc chắn muốn đăng xuất khỏi Z-Attend trên thiết bị này?"
        onClose={() => setShowLogoutModal(false)}
        actions={[
          { text: 'Hủy', close: true },
          {
            text: 'Đăng xuất',
            danger: true,
            highLight: true,
            onClick: () => {
              setShowLogoutModal(false);
              handleLogout();
            },
          },
        ]}
      />
    </Page>
  );
}
