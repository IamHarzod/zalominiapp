import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
import {
  App,
  Box,
  Button,
  Icon,
  Page,
  SnackbarProvider,
  Text,
  ZMPRouter,
  useSnackbar,
} from 'zmp-ui';
import {
  accessTokenAtom,
  activeTabAtom,
  myClassesAtom,
  tempTokenAtom,
  userAtom,
} from '@/state/auth.state';
import apiService from '@/services/api.service';
import {
  getDevMockAccountKey,
  getZaloAccessTokenSafe,
  isRunningInZaloApp,
  setDevMockAccountKey,
} from '@/services/zalo.service';
import { AppBottomNavigation } from '@/components/bottom-nav';
import HomePage from '@/pages/index';

const OnboardingModal = lazy(() =>
  import('@/components/onboarding-modal').then((m) => ({
    default: m.OnboardingModal,
  })),
);
const ClassesPage = lazy(() => import('@/pages/classes'));
const HistoryPage = lazy(() => import('@/pages/history'));
const LeaveRequestPage = lazy(() => import('@/pages/leave-request'));
const ProfilePage = lazy(() => import('@/pages/profile'));

const TabFallback = (
  <Box className="flex min-h-[100dvh] items-center justify-center bg-[#f8fafc]">
    <Text className="text-sm text-slate-500">Đang tải…</Text>
  </Box>
);

const AppShell: React.FC = () => {
  const [user, setUser] = useAtom(userAtom);
  const [accessToken, setAccessToken] = useAtom(accessTokenAtom);
  const [, setTempToken] = useAtom(tempTokenAtom);
  const [activeTab, setActiveTab] = useAtom(activeTabAtom);
  const [, setMyClasses] = useAtom(myClassesAtom);

  const [authLoading, setAuthLoading] = useState(false);
  const [restoring, setRestoring] = useState(!!accessToken);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [defaultZaloName, setDefaultZaloName] = useState('');
  const [devAccountKey, setDevAccountKey] = useState(() =>
    getDevMockAccountKey(),
  );
  const isLocalDev = !isRunningInZaloApp();

  const { openSnackbar } = useSnackbar();

  const refreshMyClasses = async () => {
    try {
      const res = await apiService.get('/attendance/my-classes');
      setMyClasses(res.data.data || []);
    } catch {
      // Ignore if offline
    }
  };

  // Chỉ khôi phục phiên 1 lần duy nhất khi mở Mini App
  useEffect(() => {
    const restoreSession = async () => {
      if (!accessToken) {
        setRestoring(false);
        return;
      }
      try {
        const res = await apiService.get('/auth/me');
        setUser(res.data.data);
        await refreshMyClasses();
      } catch {
        localStorage.removeItem('zattend_access_token');
        setAccessToken(null);
      } finally {
        setRestoring(false);
      }
    };
    restoreSession();
  }, []);

  const handleZaloLogin = async () => {
    setAuthLoading(true);
    try {
      const zaloToken = await getZaloAccessTokenSafe();
      const res = await apiService.post('/auth/zalo/login', {
        zaloAccessToken: zaloToken,
      });

      const data = res.data.data;
      if (data.isRegistered) {
        localStorage.setItem('zattend_access_token', data.accessToken);
        setAccessToken(data.accessToken);
        setUser(data.user);
        setActiveTab('home');
        await refreshMyClasses();
      } else {
        setTempToken(data.tempToken);
        setDefaultZaloName(data.zaloProfile?.name || '');
        setShowOnboarding(true);
      }
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message;
      const isNetworkOrServer = Boolean(err?.isAxiosError || err?.response);
      const detail = Array.isArray(serverMsg)
        ? serverMsg.join(', ')
        : serverMsg ||
          (isNetworkOrServer
            ? `Không thể kết nối máy chủ (${err?.message || 'Network Error'})`
            : `Lỗi xác thực Zalo (${err?.message || 'Vui lòng thử lại'})`);
      openSnackbar({
        text: detail,
        type: 'error',
        duration: 5000,
      });
    } finally {
      setAuthLoading(false);
    }
  };

  if (restoring) {
    return (
      <Page className="flex flex-col items-center justify-center bg-[#f8fafc] text-slate-900">
        <Box className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0068ff] text-white shadow-sm">
          <Icon icon="zi-qrline" size={32} />
        </Box>
        <Text className="mt-4 text-sm font-semibold text-slate-700">
          Đang khôi phục phiên Z-Attend...
        </Text>
      </Page>
    );
  }

  // Auth Guard duy nhất: chưa đăng nhập thì chỉ hiện màn hình Đăng nhập Zalo
  if (!user) {
    return (
      <Page className="flex min-h-[100svh] flex-col bg-white text-slate-900">
        {/* Phần đầu: dải nhận diện thương hiệu Marine có lưới QR tinh tế */}
        <Box
          className="zattend-marine-stage relative flex flex-1 flex-col justify-end px-6 pb-10 text-white"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 48px)' }}
        >
          <Box className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <Icon icon="zi-qrline" size={30} className="text-white" />
          </Box>
          <Text.Title
            size="xLarge"
            className="mt-5 font-bold tracking-[-0.03em] text-white"
          >
            Z-Attend
          </Text.Title>
          <Text className="mt-2 max-w-[30ch] text-sm leading-relaxed text-white/85">
            Điểm danh lớp học bằng mã QR động kết hợp xác thực vị trí GPS ngay
            trên Zalo.
          </Text>
        </Box>

        {/* Phần dưới: hành động đăng nhập neo đáy, tối ưu thao tác một tay */}
        <Box
          className="bg-white px-6 pt-6"
          style={{
            paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <Box className="divide-y divide-slate-100 border-y border-slate-100">
            <Box className="flex items-start gap-3 py-3">
              <Icon
                icon="zi-qrline"
                size={18}
                className="mt-0.5 flex-shrink-0 text-[#0068ff]"
              />
              <Box>
                <Text className="text-sm font-semibold text-slate-900">
                  Quét mã trong 3 giây
                </Text>
                <Text className="text-[13px] text-slate-500">
                  Xác nhận có mặt trực tiếp từ mã QR trên màn chiếu giảng viên.
                </Text>
              </Box>
            </Box>
            <Box className="flex items-start gap-3 py-3">
              <Icon
                icon="zi-clock-1"
                size={18}
                className="mt-0.5 flex-shrink-0 text-[#0068ff]"
              />
              <Box>
                <Text className="text-sm font-semibold text-slate-900">
                  Theo dõi chuyên cần & xin nghỉ phép
                </Text>
                <Text className="text-[13px] text-slate-500">
                  Cập nhật tỷ lệ đi học từng môn và gửi minh chứng trực tuyến.
                </Text>
              </Box>
            </Box>
          </Box>

          {isLocalDev && (
            <Box className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <Text className="text-[13px] font-semibold text-amber-900">
                Tài khoản thử nghiệm cục bộ (localhost)
              </Text>
              <input
                type="text"
                value={devAccountKey}
                onChange={(e) => {
                  setDevAccountKey(e.target.value);
                  setDevMockAccountKey(e.target.value);
                }}
                placeholder="VD: sv_01, sv_02, sv_03..."
                className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-[#0068ff] focus:outline-none"
              />
            </Box>
          )}

          <Button
            fullWidth
            size="large"
            loading={authLoading}
            onClick={handleZaloLogin}
            className="zattend-pressable mt-5 h-13 rounded-xl bg-[#0068ff] text-base font-semibold text-white"
          >
            Đăng nhập bằng Zalo
          </Button>
          <Text className="mt-3 text-center text-[13px] text-slate-400">
            Thông tin tài khoản Zalo chỉ dùng để định danh sinh viên
          </Text>
        </Box>

        {showOnboarding && (
          <Suspense fallback={null}>
            <OnboardingModal
              visible={showOnboarding}
              defaultName={defaultZaloName}
              onSuccess={() => {
                setShowOnboarding(false);
                setActiveTab('home');
                refreshMyClasses();
              }}
            />
          </Suspense>
        )}
      </Page>
    );
  }

  // SPA 1-Shell duy nhất: chỉ render đúng 1 tab đang mở + 1 BottomNavigation cố định
  return (
    <Box className="relative min-h-[100dvh] bg-[#f8fafc]">
      <Suspense fallback={TabFallback}>
        <Box key={activeTab} className="zattend-tab-enter">
          {activeTab === 'home' && <HomePage />}
          {activeTab === 'classes' && <ClassesPage />}
          {activeTab === 'history' && <HistoryPage />}
          {activeTab === 'leave' && <LeaveRequestPage />}
          {activeTab === 'profile' && <ProfilePage />}
        </Box>
      </Suspense>
      {activeTab !== 'profile' && <AppBottomNavigation />}
    </Box>
  );
};

const Layout = () => {
  return (
    <App theme="light">
      <SnackbarProvider>
        <ZMPRouter>
          <AppShell />
        </ZMPRouter>
      </SnackbarProvider>
    </App>
  );
};

export default Layout;
