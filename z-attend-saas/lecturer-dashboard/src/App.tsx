import { Suspense, lazy, startTransition, useCallback, useEffect, useState } from 'react';
import apiClient from './services/api';
import {
  MOCK_CLASSROOMS,
  MOCK_LEAVE_REQUESTS,
  MOCK_LECTURER,
} from './data/mockData';
import {
  OverviewLecturerDashboard,
  type MaModule,
} from './components/overview_lecturer_dashboard';
import { SidebarLecturerLayout } from './components/sidebar_lecturer_layout';
import { HeaderLecturerLayout } from './components/header_lecturer_layout';
import { FooterLecturerLayout } from './components/footer_lecturer_layout';
import { BottomNavLecturerLayout } from './components/bottom_nav_lecturer_layout';

const loadTrangDiemDanh = () =>
  import('./pages/TrangDiemDanh').then((m) => ({ default: m.TrangDiemDanh }));
const loadTrangLopHoc = () =>
  import('./pages/TrangLopHoc').then((m) => ({ default: m.TrangLopHoc }));
const loadTrangDuyetDon = () =>
  import('./pages/TrangDuyetDon').then((m) => ({ default: m.TrangDuyetDon }));

const TrangDiemDanh = lazy(loadTrangDiemDanh);
const TrangLopHoc = lazy(loadTrangLopHoc);
const TrangHocVien = lazy(() =>
  import('./pages/TrangHocVien').then((m) => ({ default: m.TrangHocVien })),
);
const TrangCoSoDayHoc = lazy(() =>
  import('./pages/TrangCoSoDayHoc').then((m) => ({ default: m.TrangCoSoDayHoc })),
);
const TrangLichDay = lazy(() =>
  import('./pages/TrangLichDay').then((m) => ({ default: m.TrangLichDay })),
);
const TrangHocBu = lazy(() =>
  import('./pages/TrangHocBu').then((m) => ({ default: m.TrangHocBu })),
);
const TrangTruongKhoa = lazy(() =>
  import('./pages/TrangTruongKhoa').then((m) => ({ default: m.TrangTruongKhoa })),
);
const TrangDuyetDon = lazy(loadTrangDuyetDon);
const TrangCaNhan = lazy(() =>
  import('./pages/TrangCaNhan').then((m) => ({ default: m.TrangCaNhan })),
);

const TAB_FALLBACK = (
  <div className="py-12 text-center text-sm text-slate-500">Đang tải…</div>
);

export function App() {
  const [moduleHienTai, setModuleHienTai] = useState<MaModule>('trang-chu');
  const [daMoDiemDanh, setDaMoDiemDanh] = useState(false);
  const [sidebarThuGon, setSidebarThuGon] = useState(false);
  const [moDrawerMobile, setMoDrawerMobile] = useState(false);
  const [lecturer, setLecturer] = useState<any>(null);
  const [isMockMode, setIsMockMode] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);

  // Dữ liệu dùng chung cho ô Tìm kiếm nhanh, lọc Trường & chuông Thông báo trên Header
  const [danhSachLopHeader, setDanhSachLopHeader] = useState<any[]>([]);
  const [danhSachTruongHeader, setDanhSachTruongHeader] = useState<any[]>([]);
  const [truongLocId, setTruongLocId] = useState('');
  const [donChoDuyetHeader, setDonChoDuyetHeader] = useState<any[]>([]);

  const taiDuLieuHeader = useCallback((mock: boolean) => {
    if (mock) {
      setDanhSachLopHeader(MOCK_CLASSROOMS);
      setDonChoDuyetHeader(
        MOCK_LEAVE_REQUESTS.filter((d: any) => d.status === 'PENDING'),
      );
      return;
    }
    Promise.all([
      apiClient.get('/classrooms').catch(() => ({ data: { data: [] } })),
      apiClient.get('/leave-requests').catch(() => ({ data: { data: [] } })),
      apiClient.get('/truong-hoc').catch(() => ({ data: { data: [] } })),
    ]).then(([resLop, resDon, resTruong]) => {
      setDanhSachLopHeader(resLop.data.data || []);
      setDonChoDuyetHeader(
        (resDon.data.data || []).filter((d: any) => d.status === 'PENDING'),
      );
      setDanhSachTruongHeader(resTruong.data.data || []);
    });
  }, []);

  const loginLecturer = useCallback(() => {
    setLoggedOut(false);
    apiClient
      .post('/auth/dev-lecturer-login')
      .then((res) => {
        localStorage.setItem('lecturer_token', res.data.data.accessToken);
        setLecturer(res.data.data.user);
        setIsMockMode(false);
        taiDuLieuHeader(false);
      })
      .catch(() => {
        setLecturer(MOCK_LECTURER);
        setIsMockMode(true);
        taiDuLieuHeader(true);
      });
  }, [taiDuLieuHeader]);

  useEffect(() => {
    loginLecturer();
  }, [loginLecturer]);

  // Preload 3 phân hệ hay dùng nhất khi trình duyệt rảnh
  useEffect(() => {
    if (loggedOut) return;
    const preloadCorePages = () => {
      loadTrangDiemDanh();
      loadTrangLopHoc();
      loadTrangDuyetDon();
    };
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(preloadCorePages, {
        timeout: 2500,
      });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = globalThis.setTimeout(preloadCorePages, 1000);
    return () => globalThis.clearTimeout(timer);
  }, [loggedOut]);

  const handleChonModule = useCallback((ma: MaModule) => {
    startTransition(() => {
      setModuleHienTai(ma);
      if (ma === 'diem-danh') {
        setDaMoDiemDanh(true);
      }
    });
  }, []);

  const handleToggleThuGon = useCallback(() => {
    setSidebarThuGon((prev) => !prev);
  }, []);

  const handleMoDrawerMobile = useCallback(() => {
    setMoDrawerMobile(true);
  }, []);

  const handleDongDrawerMobile = useCallback(() => {
    setMoDrawerMobile(false);
  }, []);

  const handleQuayLaiTrangChu = useCallback(() => {
    handleChonModule('trang-chu');
  }, [handleChonModule]);

  const handleMoDiemDanh = useCallback(() => {
    handleChonModule('diem-danh');
  }, [handleChonModule]);

  const handleMoHoSo = useCallback(() => {
    handleChonModule('ca-nhan');
  }, [handleChonModule]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('lecturer_token');
    setLecturer(null);
    setModuleHienTai('trang-chu');
    setDaMoDiemDanh(false);
    setMoDrawerMobile(false);
    setLoggedOut(true);
  }, []);

  if (loggedOut) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f9] px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0068ff] text-xl font-extrabold text-white">
            Z
          </div>
          <h1 className="text-xl font-bold text-slate-900">Z-Attend Giảng viên</h1>
          <p className="mt-2 text-sm text-slate-500">
            Bạn đã đăng xuất khỏi hệ thống quản lý điểm danh.
          </p>
          <button
            type="button"
            onClick={loginLecturer}
            className="mt-6 w-full rounded-xl bg-[#0068ff] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
          >
            Đăng nhập lại tài khoản Giảng viên
          </button>
        </div>
      </div>
    );
  }

  const lecturerName = lecturer?.fullName || MOCK_LECTURER.fullName;
  const lecturerInitial = lecturerName
    .trim()
    .split(/\s+/)
    .slice(-1)[0]
    ?.charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900">
      {/* Sidebar trái cố định trên Desktop + Drawer trên Mobile */}
      <SidebarLecturerLayout
        moduleHienTai={moduleHienTai}
        thuGon={sidebarThuGon}
        moTrenMobile={moDrawerMobile}
        tenTruong={lecturer?.schoolName}
        onChonModule={handleChonModule}
        onToggleThuGon={handleToggleThuGon}
        onDongMobile={handleDongDrawerMobile}
        onDangXuat={handleLogout}
      />

      {/* Bố cục 3 phần chuẩn Web: Header -> Body -> Footer */}
      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-200 ${
          sidebarThuGon ? 'md:pl-[72px]' : 'md:pl-64'
        }`}
      >
        {/* 1. HEADER */}
        <HeaderLecturerLayout
          moduleHienTai={moduleHienTai}
          lecturer={lecturer}
          lecturerName={lecturerName}
          lecturerInitial={lecturerInitial}
          isMockMode={isMockMode}
          danhSachLop={danhSachLopHeader}
          danhSachTruong={danhSachTruongHeader}
          truongLocId={truongLocId}
          donChoDuyet={donChoDuyetHeader}
          onDoiTruongLoc={setTruongLocId}
          onMoMenuMobile={handleMoDrawerMobile}
          onChonModule={handleChonModule}
        />

        {/* 2. BODY */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 md:py-7 lg:px-8">
          <Suspense fallback={TAB_FALLBACK}>
            {moduleHienTai === 'trang-chu' && (
              <OverviewLecturerDashboard
                isMockMode={isMockMode}
                tenGiangVien={lecturerName}
                tenTruong={lecturer?.schoolName}
                onChonModule={handleChonModule}
              />
            )}
            {(daMoDiemDanh || moduleHienTai === 'diem-danh') && (
              <div className={moduleHienTai === 'diem-danh' ? '' : 'hidden'}>
                <TrangDiemDanh
                  isMockMode={isMockMode}
                  truongLocId={truongLocId}
                  isVisible={moduleHienTai === 'diem-danh'}
                />
              </div>
            )}
            {moduleHienTai === 'lop-hoc' && (
              <TrangLopHoc isMockMode={isMockMode} truongLocId={truongLocId} />
            )}
            {moduleHienTai === 'hoc-vien' && (
              <TrangHocVien
                isMockMode={isMockMode}
                onQuayLai={handleQuayLaiTrangChu}
              />
            )}
            {moduleHienTai === 'co-so' && (
              <TrangCoSoDayHoc
                isMockMode={isMockMode}
                onQuayLai={handleQuayLaiTrangChu}
              />
            )}
            {moduleHienTai === 'lich-day' && (
              <TrangLichDay
                isMockMode={isMockMode}
                onMoDiemDanh={handleMoDiemDanh}
              />
            )}
            {moduleHienTai === 'hoc-bu' && (
              <TrangHocBu
                isMockMode={isMockMode}
                onMoDiemDanh={handleMoDiemDanh}
              />
            )}
            {moduleHienTai === 'truong-khoa' && (
              <TrangTruongKhoa
                isMockMode={isMockMode}
                lecturer={lecturer || MOCK_LECTURER}
                onQuayLai={handleQuayLaiTrangChu}
                onMoHoSo={handleMoHoSo}
              />
            )}
            {moduleHienTai === 'don-phep' && <TrangDuyetDon isMockMode={isMockMode} />}
            {moduleHienTai === 'ca-nhan' && (
              <TrangCaNhan
                lecturer={lecturer || MOCK_LECTURER}
                isMockMode={isMockMode}
                onUpdated={setLecturer}
                onBack={handleQuayLaiTrangChu}
                onLogout={handleLogout}
              />
            )}
          </Suspense>
        </main>

        {/* 3. FOOTER */}
        <FooterLecturerLayout
          tenTruong={lecturer?.schoolName}
          isMockMode={isMockMode}
          onChonModule={handleChonModule}
        />
      </div>

      {/* Bottom Navigation giữ riêng cho Mobile */}
      <BottomNavLecturerLayout
        moduleHienTai={moduleHienTai}
        onChonModule={handleChonModule}
      />
    </div>
  );
}

export default App;
