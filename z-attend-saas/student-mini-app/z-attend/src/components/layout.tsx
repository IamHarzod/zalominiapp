import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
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
import { ZAttendLogo, ZAttendLogoIcon } from '@/components/logo';
import HomePage from '@/pages/index';

const OnboardingModal = lazy(() =>
  import('@/components/onboarding-modal').then((m) => ({
    default: m.OnboardingModal,
  })),
);
const loadClassesPage = () => import('@/pages/classes');
const loadHistoryPage = () => import('@/pages/history');
const loadLeaveRequestPage = () => import('@/pages/leave-request');
const loadProfilePage = () => import('@/pages/profile');

const ClassesPage = lazy(loadClassesPage);
const HistoryPage = lazy(loadHistoryPage);
const LeaveRequestPage = lazy(loadLeaveRequestPage);
const ProfilePage = lazy(loadProfilePage);

const TabFallback = (
  <Box className="flex min-h-[100dvh] items-center justify-center bg-[#f8fafc]">
    <Text className="text-sm text-slate-500">Đang tải…</Text>
  </Box>
);

const AppShell: React.FC = () => {
  const [user, setUser] = useAtom(userAtom);
  const [accessToken, setAccessToken] = useAtom(accessTokenAtom);
  const setTempToken = useSetAtom(tempTokenAtom);
  const [activeTab, setActiveTab] = useAtom(activeTabAtom);
  const setMyClasses = useSetAtom(myClassesAtom);

  const [authLoading, setAuthLoading] = useState(false);
  const [restoring, setRestoring] = useState(!!accessToken);
  const [splashPhase, setSplashPhase] = useState<'active' | 'exiting' | 'done'>('active');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [defaultZaloName, setDefaultZaloName] = useState('');
  const [devAccountKey, setDevAccountKey] = useState(() =>
    getDevMockAccountKey(),
  );
  const isLocalDev = !isRunningInZaloApp();

  const { openSnackbar } = useSnackbar();

  // Hiệu ứng splash intro ngắn (vòng tròn lan tỏa -> logo Z-Attend trung tâm -> mở giao diện)
  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setSplashPhase('exiting');
    }, 950);
    const doneTimer = window.setTimeout(() => {
      setSplashPhase('done');
    }, 1220);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const refreshMyClasses = useCallback(async () => {
    try {
      const res = await apiService.get('/attendance/my-classes');
      setMyClasses(res.data.data || []);
    } catch {
      // Ignore if offline
    }
  }, [setMyClasses]);

  // Chỉ khôi phục phiên 1 lần duy nhất khi mở Mini App (song song /auth/me và /my-classes)
  useEffect(() => {
    const restoreSession = async () => {
      if (!accessToken) {
        setRestoring(false);
        return;
      }
      try {
        const [meRes, classesRes] = await Promise.all([
          apiService.get('/auth/me'),
          apiService
            .get('/attendance/my-classes')
            .catch(() => ({ data: { data: [] } })),
        ]);
        setUser(meRes.data.data);
        setMyClasses(classesRes.data.data || []);
      } catch {
        localStorage.removeItem('zattend_access_token');
        setAccessToken(null);
      } finally {
        setRestoring(false);
      }
    };
    restoreSession();
  }, []);

  // Preload các tab lazy lúc trình duyệt rảnh để chuyển tab không bị khựng
  useEffect(() => {
    if (!user) return;
    const preloadTabs = () => {
      loadClassesPage();
      loadHistoryPage();
      loadLeaveRequestPage();
      loadProfilePage();
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = (window as any).requestIdleCallback(preloadTabs, {
        timeout: 2000,
      });
      return () => (window as any).cancelIdleCallback(idleId);
    }
    const timer = window.setTimeout(preloadTabs, 800);
    return () => window.clearTimeout(timer);
  }, [user]);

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

  const splashOverlay =
    splashPhase !== 'done' ? (
      <Box
        aria-hidden="true"
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-white ${
          splashPhase === 'exiting' ? 'zattend-splash-exit' : ''
        }`}
      >
        {/* Vòng tròn Marine mở rộng và tan dần vào nền trắng */}
        <Box className="zattend-splash-circle pointer-events-none absolute inset-0 bg-[#4b79c9]" />

        {/* Logo thương hiệu trung tâm */}
        <Box className="zattend-splash-logo relative z-10 flex flex-col items-center">
          <ZAttendLogo iconSize={96} wordmarkClassName="text-[28px]" />
          <Text className="mt-2.5 text-[11px] font-semibold tracking-[0.16em] text-slate-400">
            ĐIỂM DANH THÔNG MINH
          </Text>
        </Box>
      </Box>
    ) : null;

  if (restoring) {
    return (
      <Page className="relative flex flex-col items-center justify-center bg-white text-slate-900">
        {splashOverlay}
        <ZAttendLogoIcon size={64} />
        <Text className="mt-4 text-sm font-semibold text-slate-700">
          Đang khôi phục phiên Z-Attend…
        </Text>
      </Page>
    );
  }

  // Auth Guard duy nhất: giao diện chào mừng tinh gọn chuẩn Zalo Mini App
  if (!user) {
    return (
      <Page className="relative flex min-h-[100dvh] flex-col bg-[#f8fafc] text-slate-900">
        {splashOverlay}

        <Box
          className="mx-auto flex w-full max-w-[440px] flex-1 flex-col"
          style={{
            paddingTop:
              'calc(var(--zaui-safe-area-inset-top, env(safe-area-inset-top, 0px)) + 48px)',
          }}
        >
          {/* Vùng nhận diện thương hiệu + tiêu đề chính (1 điểm nhấn, không trùng lặp CTA) */}
          <Box className="px-5 pt-3 pb-6">
            <Box className="pr-24">
              <ZAttendLogo
                horizontal
                iconSize={32}
                wordmarkClassName="text-[19px]"
              />
            </Box>

            <h1
              className="mt-6 text-[26px] font-bold leading-[1.2] tracking-[-0.025em] text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Điểm danh lớp học nhanh và chính xác
            </h1>
            <Text className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Quét mã QR trên màn chiếu giảng viên để xác nhận có mặt và theo dõi
              chuyên cần từng học phần.
            </Text>
          </Box>

          {/* Danh sách chức năng dạng native phẳng, không dùng lưới card trùng lặp */}
          <Box className="zattend-reveal-up divide-y divide-slate-100 border-y border-slate-200 bg-white sm:mx-5 sm:rounded-2xl sm:border">
            <Box className="flex items-start gap-3.5 px-5 py-4">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#0068ff]/[0.08] text-[#0068ff]"
              >
                <Icon icon="zi-qrline" size={18} />
              </span>
              <Box className="min-w-0 flex-1">
                <Text className="text-sm font-semibold text-slate-900">
                  Quét mã QR tại phòng học
                </Text>
                <Text className="mt-0.5 text-[13px] leading-snug text-slate-600">
                  Xác thực mã động từ giảng viên kết hợp vị trí GPS trong phạm vi lớp.
                </Text>
              </Box>
            </Box>

            <Box className="flex items-start gap-3.5 px-5 py-4">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#0068ff]/[0.08] text-[#0068ff]"
              >
                <Icon icon="zi-clock-1" size={18} />
              </span>
              <Box className="min-w-0 flex-1">
                <Text className="text-sm font-semibold text-slate-900">
                  Theo dõi lịch sử chuyên cần
                </Text>
                <Text className="mt-0.5 text-[13px] leading-snug text-slate-600">
                  Cập nhật số buổi có mặt, đi muộn và cảnh báo nghỉ quá giới hạn.
                </Text>
              </Box>
            </Box>

            <Box className="flex items-start gap-3.5 px-5 py-4">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#0068ff]/[0.08] text-[#0068ff]"
              >
                <Icon icon="zi-note" size={18} />
              </span>
              <Box className="min-w-0 flex-1">
                <Text className="text-sm font-semibold text-slate-900">
                  Gửi đơn xin nghỉ phép
                </Text>
                <Text className="mt-0.5 text-[13px] leading-snug text-slate-600">
                  Đính kèm ảnh minh chứng để giảng viên đối chiếu và xét duyệt trực tiếp.
                </Text>
              </Box>
            </Box>
          </Box>

          {/* Chọn tài khoản thử nghiệm (chỉ hiển thị khi chạy localhost) */}
          {isLocalDev && (
            <Box className="mx-5 mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <Box className="flex items-center justify-between gap-2">
                <label
                  htmlFor="dev-mock-account"
                  className="text-[13px] font-medium text-slate-700"
                >
                  Tài khoản thử nghiệm cục bộ
                </label>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  Localhost
                </span>
              </Box>
              <input
                id="dev-mock-account"
                name="devAccountKey"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={devAccountKey}
                onChange={(e) => {
                  setDevAccountKey(e.target.value);
                  setDevMockAccountKey(e.target.value);
                }}
                placeholder="VD: sv_01, sv_02, phamnam…"
                className="mt-2 h-10 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 text-sm text-slate-900 transition-colors focus:border-[#0068ff] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/25"
              />
            </Box>
          )}

          {/* Hành động chính duy nhất neo gọn ở đáy */}
          <Box
            className="mt-auto px-5 pt-6"
            style={{
              paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            <Button
              fullWidth
              size="large"
              loading={authLoading}
              onClick={handleZaloLogin}
              className="zattend-pressable h-13 rounded-xl bg-[#0068ff] text-base font-semibold text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
            >
              {authLoading ? 'Đang kết nối Zalo…' : 'Đăng nhập bằng Zalo'}
            </Button>
            <Text className="mt-3 text-center text-[13px] leading-snug text-slate-500">
              Tài khoản Zalo chỉ dùng để định danh sinh viên và đồng bộ lớp học.
            </Text>
          </Box>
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
