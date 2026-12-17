import { Suspense, lazy, startTransition, useCallback, useEffect, useState } from 'react';
import apiClient from './services/api';
import {
  OverviewLecturerDashboard,
  type MaModule,
} from './components/overview_lecturer_dashboard';
import {
  SidebarLecturerLayout,
  type KhongGianLamViec,
} from './components/sidebar_lecturer_layout';
import { HeaderLecturerLayout } from './components/header_lecturer_layout';
import { FooterLecturerLayout } from './components/footer_lecturer_layout';
import { BottomNavLecturerLayout } from './components/bottom_nav_lecturer_layout';
import { TrangDangNhap } from './pages/TrangDangNhap';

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
const TrangQuanLyGiangVien = lazy(() =>
  import('./pages/TrangQuanLyGiangVien').then((m) => ({
    default: m.TrangQuanLyGiangVien,
  })),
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
  const [khongGian, setKhongGian] = useState<KhongGianLamViec>('giang-day');
  const [daMoDiemDanh, setDaMoDiemDanh] = useState(false);
  const [sidebarThuGon, setSidebarThuGon] = useState(false);
  const [moDrawerMobile, setMoDrawerMobile] = useState(false);
  const [lecturer, setLecturer] = useState<any>(null);
  const [dangKhoiPhucPhien, setDangKhoiPhucPhien] = useState(() =>
    Boolean(localStorage.getItem('lecturer_token')),
  );
  const isMockMode = false;

  // Dữ liệu dùng chung cho ô Tìm kiếm nhanh, lọc Trường & chuông Thông báo trên Header
  const [danhSachLopHeader, setDanhSachLopHeader] = useState<any[]>([]);
  const [danhSachTruongHeader, setDanhSachTruongHeader] = useState<any[]>([]);
  const [truongLocId, setTruongLocId] = useState('');
  const [donChoDuyetHeader, setDonChoDuyetHeader] = useState<any[]>([]);

  const taiDuLieuHeader = useCallback(() => {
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

  const apDungTrangThaiDangNhap = useCallback(
    (user: any) => {
      setLecturer(user);
      if (user?.role === 'ADMIN') {
        setKhongGian('quan-tri');
        setModuleHienTai('giang-vien');
      } else {
        setKhongGian('giang-day');
        setModuleHienTai('trang-chu');
      }
      taiDuLieuHeader();
    },
    [taiDuLieuHeader],
  );

  const handleLogout = useCallback(() => {
    localStorage.removeItem('lecturer_token');
    setLecturer(null);
    setKhongGian('giang-day');
    setModuleHienTai('trang-chu');
    setDaMoDiemDanh(false);
    setMoDrawerMobile(false);
    setDanhSachLopHeader([]);
    setDonChoDuyetHeader([]);
    setTruongLocId('');
  }, []);

  // Khôi phục phiên đăng nhập thật từ JWT đã lưu (tuyệt đối không rơi sang Mock Mode)
  useEffect(() => {
    const token = localStorage.getItem('lecturer_token');
    if (!token) {
      setDangKhoiPhucPhien(false);
      return;
    }

    let cancelled = false;
    apiClient
      .get('/auth/me')
      .then((res) => {
        if (cancelled) return;
        const user = res.data?.data;
        if (user && (user.role === 'LECTURER' || user.role === 'ADMIN')) {
          apDungTrangThaiDangNhap(user);
        } else {
          localStorage.removeItem('lecturer_token');
          setLecturer(null);
        }
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('lecturer_token');
        setLecturer(null);
      })
      .finally(() => {
        if (!cancelled) setDangKhoiPhucPhien(false);
      });

    return () => {
      cancelled = true;
    };
  }, [apDungTrangThaiDangNhap]);

  useEffect(() => {
    const onUnauthorized = () => handleLogout();
    window.addEventListener('zattend:unauthorized', onUnauthorized);
    return () => {
      window.removeEventListener('zattend:unauthorized', onUnauthorized);
    };
  }, [handleLogout]);

  // Preload 3 phân hệ hay dùng nhất khi trình duyệt rảnh
  useEffect(() => {
    if (!lecturer) return;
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
  }, [lecturer]);

  const handleDoiKhongGian = useCallback((kg: KhongGianLamViec) => {
    startTransition(() => {
      setKhongGian(kg);
      setModuleHienTai(kg === 'quan-tri' ? 'giang-vien' : 'trang-chu');
    });
  }, []);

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

  if (dangKhoiPhucPhien) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7f9] px-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0068ff] text-lg font-extrabold text-white shadow-sm">
          Z
        </div>
        <p className="mt-3 text-sm font-medium text-slate-600">
          Đang khôi phục phiên đăng nhập…
        </p>
      </div>
    );
  }

  if (!lecturer) {
    return (
      <TrangDangNhap
        onLoginSuccess={({ user }) => apDungTrangThaiDangNhap(user)}
      />
    );
  }

  const laAdmin = lecturer?.role === 'ADMIN';
  const lecturerName = lecturer?.fullName || 'Giảng viên';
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
        laAdmin={laAdmin}
        khongGian={khongGian}
        onDoiKhongGian={handleDoiKhongGian}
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
                lecturer={lecturer}
                onQuayLai={handleQuayLaiTrangChu}
                onMoHoSo={handleMoHoSo}
              />
            )}
            {moduleHienTai === 'giang-vien' && laAdmin && (
              <TrangQuanLyGiangVien currentUserId={lecturer?.id} />
            )}
            {moduleHienTai === 'don-phep' && <TrangDuyetDon isMockMode={isMockMode} />}
            {moduleHienTai === 'ca-nhan' && (
              <TrangCaNhan
                lecturer={lecturer}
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
