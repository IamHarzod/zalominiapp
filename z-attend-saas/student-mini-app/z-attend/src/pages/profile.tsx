import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { clearAllLeaveDrafts } from '@/services/leave-draft.service';
import { SearchableSelectSheet } from '@/components/searchable-select-sheet';

export default function ProfilePage() {
  const [user, setUser] = useAtom(userAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);
  const setActiveTab = useSetAtom(activeTabAtom);
  const setMyClasses = useSetAtom(myClassesAtom);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [administrativeClass, setAdministrativeClass] = useState(
    user?.administrativeClass || '',
  );
  const [cohort, setCohort] = useState(user?.cohort || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [fullNameError, setFullNameError] = useState('');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  // Song bằng / Văn bằng 2 (ho_so_sinh_vien)
  const [danhSachHoSo, setDanhSachHoSo] = useState<any[]>([]);
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [hienModalThemHoSo, setHienModalThemHoSo] = useState(false);
  const [truongMoiId, setTruongMoiId] = useState('');
  const [khoaMoiId, setKhoaMoiId] = useState('');
  const [mssvMoi, setMssvMoi] = useState('');
  const [lopMoi, setLopMoi] = useState('');
  const [khoaHocMoi, setKhoaHocMoi] = useState('');
  const [dangXuLyHoSo, setDangXuLyHoSo] = useState(false);
  const [hoSoFormErrors, setHoSoFormErrors] = useState<{
    truongMoiId?: string;
    mssvMoi?: string;
  }>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fullNameBoxRef = useRef<HTMLDivElement | null>(null);
  const truongMoiBoxRef = useRef<HTMLDivElement | null>(null);
  const mssvMoiBoxRef = useRef<HTMLDivElement | null>(null);
  const { openSnackbar } = useSnackbar();

  const hasUnsavedChanges =
    Boolean(user) &&
    (fullName.trim() !== (user?.fullName || '').trim() ||
      administrativeClass.trim() !== (user?.administrativeClass || '').trim() ||
      cohort.trim() !== (user?.cohort || '').trim() ||
      avatarUrl !== (user?.avatarUrl || ''));

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const taiDanhSachHoSo = async () => {
    try {
      const res = await apiService.get('/ho-so-sinh-vien');
      setDanhSachHoSo(res.data.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    taiDanhSachHoSo();
    apiService
      .get('/truong-hoc')
      .then((res) => {
        const list = res.data.data || [];
        setDanhSachTruong(list);
        if (list.length > 0) {
          setTruongMoiId(list[0].id);
          setKhoaMoiId(list[0].danhSachKhoa?.[0]?.id || '');
        }
      })
      .catch(() => { });
  }, []);

  const danhSachKhoaMoi = useMemo(
    () =>
      danhSachTruong.find((t) => t.id === truongMoiId)?.danhSachKhoa || [],
    [danhSachTruong, truongMoiId],
  );

  const truongOptions = useMemo(
    () =>
      danhSachTruong.map((t) => ({
        value: t.id,
        label: t.tenTruong,
        subLabel: t.maTruong,
      })),
    [danhSachTruong],
  );

  const khoaOptions = useMemo(
    () =>
      danhSachKhoaMoi.map((k: any) => ({
        value: k.id,
        label: k.tenKhoa,
        subLabel: k.maKhoa,
      })),
    [danhSachKhoaMoi],
  );

  const handleChuyenHoSo = async (hoSoId: string) => {
    setDangXuLyHoSo(true);
    try {
      const res = await apiService.post(`/ho-so-sinh-vien/${hoSoId}/kich-hoat`);
      const updatedUser = res.data.data?.user;
      if (updatedUser) {
        setUser(updatedUser);
        setAdministrativeClass(updatedUser.administrativeClass || '');
        setCohort(updatedUser.cohort || '');
      }
      await taiDanhSachHoSo();
      openSnackbar({
        text: 'Đã chuyển sang hồ sơ học tập mới!',
        type: 'success',
      });
    } catch (err: any) {
      openSnackbar({
        text: err?.response?.data?.message || 'Không thể chuyển hồ sơ.',
        type: 'error',
      });
    } finally {
      setDangXuLyHoSo(false);
    }
  };

  const handleThemHoSoMoi = async () => {
    const nextErrors: { truongMoiId?: string; mssvMoi?: string } = {};
    if (!truongMoiId) {
      nextErrors.truongMoiId = 'Vui lòng chọn Trường học.';
    }
    if (!mssvMoi.trim()) {
      nextErrors.mssvMoi = 'Vui lòng nhập Mã số sinh viên (MSSV).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setHoSoFormErrors(nextErrors);
      const firstBox = nextErrors.truongMoiId
        ? truongMoiBoxRef.current
        : mssvMoiBoxRef.current;
      firstBox?.querySelector<HTMLElement>('button, input')?.focus();
      openSnackbar({
        text: 'Vui lòng điền đầy đủ Trường học và MSSV mới.',
        type: 'warning',
      });
      return;
    }
    setHoSoFormErrors({});
    setDangXuLyHoSo(true);
    try {
      await apiService.post('/ho-so-sinh-vien', {
        truongHocId: truongMoiId,
        khoaBoMonId: khoaMoiId || undefined,
        maSinhVien: mssvMoi.trim(),
        lopHanhChinh: lopMoi.trim() || undefined,
        khoaHoc: khoaHocMoi.trim() || undefined,
      });
      setHienModalThemHoSo(false);
      setMssvMoi('');
      setLopMoi('');
      setKhoaHocMoi('');
      await taiDanhSachHoSo();
      openSnackbar({
        text: 'Đã thêm hồ sơ học tập mới (Song bằng / VB2)!',
        type: 'success',
      });
    } catch (err: any) {
      openSnackbar({
        text: err?.response?.data?.message || 'Không thể thêm hồ sơ mới.',
        type: 'error',
      });
    } finally {
      setDangXuLyHoSo(false);
    }
  };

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
      fullNameBoxRef.current?.querySelector('input')?.focus();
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
    clearAllLeaveDrafts();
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
        onBackClick={() => {
          if (hasUnsavedChanges) {
            setShowDiscardModal(true);
            return;
          }
          setActiveTab('home');
        }}
        className="zaui-header-white"
      />

      <Box
        className="space-y-4"
        style={{
          paddingTop:
            'calc(var(--zaui-safe-area-inset-top, env(safe-area-inset-top, 0px)) + 52px)',
        }}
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

          <div ref={fullNameBoxRef}>
            <Input
              label="Họ và tên"
              name="fullName"
              autoComplete="name"
              aria-invalid={Boolean(fullNameError)}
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
          </div>
          <Box className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <Text className="text-xs font-medium text-slate-500">
              Trường đang kích hoạt (khóa theo hồ sơ MSSV)
            </Text>
            <Text className="mt-0.5 text-sm font-semibold text-slate-900">
              {user.schoolName || 'Chưa liên kết trường'}
            </Text>
          </Box>
          <Box className="grid grid-cols-2 gap-3">
            <Input
              label="Lớp hành chính"
              name="administrativeClass"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={administrativeClass}
              onChange={(e) => setAdministrativeClass(e.target.value)}
              placeholder="VD: 23DTHA1…"
            />
            <Input
              label="Khóa học"
              name="cohort"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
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
            {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
          </Button>
        </Box>

        {/* Danh sách chương trình đào tạo (Văn bằng chính + Song bằng / Văn bằng 2) */}
        <Box className="border-y border-slate-200 bg-white">
          <Box className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5">
            <Text.Title
              size="small"
              className="font-semibold tracking-[-0.01em] text-slate-900"
            >
              Chương trình đào tạo
            </Text.Title>
            <button
              type="button"
              onClick={() => setHienModalThemHoSo(true)}
              className="flex-shrink-0 rounded-lg bg-[#0068ff]/10 px-2.5 py-1 text-xs font-semibold text-[#0068ff] transition-colors hover:bg-[#0068ff]/15 active:bg-[#0068ff]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]"
            >
              + Thêm Song bằng / VB2
            </button>
          </Box>

          <Box className="divide-y divide-slate-100 px-4">
            {danhSachHoSo.length === 0 ? (
              <Box className="py-3 text-[13px] text-slate-500">
                Văn bằng chính:{' '}
                <span translate="no" className="tabular-nums font-medium text-slate-700">
                  {user.studentCode}
                </span>{' '}
                — {user.schoolName}
              </Box>
            ) : (
                danhSachHoSo.map((hs, idx) => (
                  <Box
                    key={hs.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <Box className="min-w-0 flex-1">
                        <Box className="flex items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${idx === 0
                                ? 'bg-blue-50 text-[#0068ff]'
                                : 'bg-violet-50 text-violet-700'
                              }`}
                          >
                            {idx === 0 ? 'Văn bằng chính' : 'Song bằng / VB2'}
                          </span>
                        </Box>
                        <Text className="mt-1 truncate text-sm font-semibold text-slate-900">
                          {hs.truongHoc?.tenTruong || 'Trường học'}
                        </Text>
                        <Text className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">
                          MSSV:{' '}
                          <strong translate="no" className="text-slate-800">
                            {hs.maSinhVien}
                          </strong>
                          {hs.khoaBoMon?.tenKhoa ? ` • ${hs.khoaBoMon.tenKhoa}` : ''}
                        </Text>
                    </Box>
                    {hs.laMacDinh ? (
                      <span className="flex-shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        Đang dùng
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={dangXuLyHoSo}
                        aria-label={`Chuyển sang hồ sơ ${hs.truongHoc?.tenTruong || hs.maSinhVien}`}
                        onClick={() => handleChuyenHoSo(hs.id)}
                        className="flex-shrink-0 rounded-lg border border-[#0068ff] px-2.5 py-1 text-xs font-semibold text-[#0068ff] transition-colors hover:bg-[#0068ff]/10 active:bg-[#0068ff]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] disabled:opacity-40"
                      >
                        Chuyển sang
                      </button>
                    )}
                  </Box>
                ))
              )}
          </Box>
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
            <Box className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="flex-shrink-0 text-slate-600">
                Mã số sinh viên
              </span>
              <span
                translate="no"
                className="min-w-0 truncate tabular-nums font-semibold text-slate-900"
              >
                {user.studentCode}
              </span>
            </Box>
            <Box className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="flex-shrink-0 text-slate-600">
                Số điện thoại
              </span>
              <span
                translate="no"
                className="min-w-0 truncate tabular-nums font-semibold text-slate-900"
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
            className="h-11 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
          >
            Đăng xuất tài khoản
          </Button>
        </Box>
      </Box>

      <Modal
        visible={hienModalThemHoSo}
        title="Thêm hồ sơ Song bằng / VB2"
        description="Mỗi hồ sơ gắn chặt 1 Trường và 1 MSSV duy nhất trên cùng tài khoản Zalo của bạn."
        onClose={() => {
          setHienModalThemHoSo(false);
          setHoSoFormErrors({});
        }}
      >
        <Box className="overscroll-contain space-y-3 pt-2">
          {danhSachTruong.length > 0 && (
            <div ref={truongMoiBoxRef}>
              <SearchableSelectSheet
                label="Trường học"
                placeholder="Chọn trường đại học…"
                value={truongMoiId}
                options={truongOptions}
                onChange={(id) => {
                  setTruongMoiId(id);
                  setHoSoFormErrors((prev) => ({
                    ...prev,
                    truongMoiId: undefined,
                  }));
                  const truong = danhSachTruong.find((t) => t.id === id);
                  setKhoaMoiId(truong?.danhSachKhoa?.[0]?.id || '');
                }}
              />
              {hoSoFormErrors.truongMoiId && (
                <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                  {hoSoFormErrors.truongMoiId}
                </Text>
              )}
            </div>
          )}
          {danhSachKhoaMoi.length > 0 && (
            <SearchableSelectSheet
              label="Khoa / Ngành học"
              placeholder="Chọn khoa / ngành…"
              value={khoaMoiId}
              options={khoaOptions}
              onChange={(val) => setKhoaMoiId(val)}
            />
          )}
          <div ref={mssvMoiBoxRef}>
            <Input
              label="Mã số sinh viên (MSSV)"
              name="mssvMoi"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={Boolean(hoSoFormErrors.mssvMoi)}
              placeholder="VD: 24520123…"
              value={mssvMoi}
              onChange={(e) => {
                setMssvMoi(e.target.value);
                if (e.target.value.trim()) {
                  setHoSoFormErrors((prev) => ({
                    ...prev,
                    mssvMoi: undefined,
                  }));
                }
              }}
            />
            {hoSoFormErrors.mssvMoi && (
              <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                {hoSoFormErrors.mssvMoi}
              </Text>
            )}
          </div>
          <Box className="grid grid-cols-2 gap-2.5">
            <Input
              label="Lớp hành chính"
              name="lopMoi"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="VD: VB2-CNTT…"
              value={lopMoi}
              onChange={(e) => setLopMoi(e.target.value)}
            />
            <Input
              label="Khóa học"
              name="khoaHocMoi"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="VD: K24…"
              value={khoaHocMoi}
              onChange={(e) => setKhoaHocMoi(e.target.value)}
            />
          </Box>
          <Box className="flex gap-2 pt-1">
            <Button
              fullWidth
              variant="secondary"
              onClick={() => {
                setHienModalThemHoSo(false);
                setHoSoFormErrors({});
              }}
            >
              Hủy
            </Button>
            <Button
              fullWidth
              loading={dangXuLyHoSo}
              onClick={handleThemHoSoMoi}
              className="bg-[#0068ff] text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
            >
              {dangXuLyHoSo ? 'Đang thêm…' : 'Thêm hồ sơ'}
            </Button>
          </Box>
        </Box>
      </Modal>

      <Modal
        visible={showDiscardModal}
        title="Thay đổi chưa được lưu"
        description="Bạn có thay đổi thông tin cá nhân chưa lưu. Bạn có chắc muốn rời khỏi trang này?"
        onClose={() => setShowDiscardModal(false)}
        actions={[
          {
            text: 'Ở lại',
            close: true,
            onClick: () => setShowDiscardModal(false),
          },
          {
            text: 'Rời khỏi',
            danger: true,
            highLight: true,
            onClick: () => {
              setShowDiscardModal(false);
              setActiveTab('home');
            },
          },
        ]}
      />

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
