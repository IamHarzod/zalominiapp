import React from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { MaModule } from './overview_lecturer_dashboard';

export interface ThongTinModule {
  ma: MaModule;
  ten: string;
  moTaNgan: string;
}

export const THONG_TIN_TRANG: Record<MaModule, ThongTinModule> = {
  'trang-chu': {
    ma: 'trang-chu',
    ten: 'Tổng quan',
    moTaNgan: 'Theo dõi nhanh lịch dạy hôm nay, sĩ số và đơn xin nghỉ',
  },
  'diem-danh': {
    ma: 'diem-danh',
    ten: 'Điểm danh QR',
    moTaNgan: 'Phát mã QR động đổi mới mỗi 10 giây kết hợp xác thực GPS',
  },
  'lich-day': {
    ma: 'lich-day',
    ten: 'Lịch dạy',
    moTaNgan: 'Thời khóa biểu cố định hàng tuần theo múi giờ Việt Nam (UTC+7)',
  },
  'hoc-bu': {
    ma: 'hoc-bu',
    ten: 'Học bù',
    moTaNgan: 'Quản lý lịch học bù cả lớp và học bù cá nhân',
  },
  'lop-hoc': {
    ma: 'lop-hoc',
    ten: 'Lớp học',
    moTaNgan: 'Quản lý lớp học phần, import sinh viên và dự báo cấm thi AI',
  },
  'hoc-vien': {
    ma: 'hoc-vien',
    ten: 'Học viên',
    moTaNgan: 'Danh bạ học viên toàn bộ các lớp và trạng thái liên kết Zalo',
  },
  'don-phep': {
    ma: 'don-phep',
    ten: 'Đơn xin nghỉ',
    moTaNgan: 'Xét duyệt đơn xin nghỉ phép kèm minh chứng của sinh viên',
  },
  'co-so': {
    ma: 'co-so',
    ten: 'Cơ sở dạy học',
    moTaNgan: 'Điểm neo tọa độ GPS dùng chung theo trường học',
  },
  'truong-khoa': {
    ma: 'truong-khoa',
    ten: 'Trường & Khoa',
    moTaNgan: 'Danh mục chuẩn hóa Trường đại học và Khoa / Bộ môn',
  },
  'giang-vien': {
    ma: 'giang-vien',
    ten: 'Quản lý Giảng viên',
    moTaNgan: 'Phê duyệt đăng ký mới, cấp tài khoản và quản lý quyền truy cập',
  },
  'ca-nhan': {
    ma: 'ca-nhan',
    ten: 'Hồ sơ cá nhân',
    moTaNgan: 'Thông tin tài khoản, ảnh đại diện và đơn vị công tác',
  },
};

  const NHOM_DIEU_HUONG_QUAN_TRI: Array<{
    tieuDe: string;
    muc: Array<{
      ma: MaModule;
      nhan: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
    }>;
  }> = [
  {
  tieuDe: 'Quản trị hệ thống',
  muc: [
  { ma: 'giang-vien', nhan: 'Quản lý Giảng viên', icon: ShieldCheck },
  { ma: 'truong-khoa', nhan: 'Trường & Khoa', icon: GraduationCap },
  ],
  },
  ];

  const NHOM_DIEU_HUONG_GIANG_DAY: Array<{
    tieuDe: string;
    muc: Array<{
      ma: MaModule;
      nhan: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
    }>;
  }> = [
  {
  tieuDe: 'Giảng dạy',
  muc: [
  { ma: 'trang-chu', nhan: 'Tổng quan', icon: LayoutDashboard },
  { ma: 'diem-danh', nhan: 'Điểm danh QR', icon: CheckCircle2 },
  { ma: 'lich-day', nhan: 'Lịch dạy', icon: CalendarDays },
  { ma: 'hoc-bu', nhan: 'Học bù', icon: RotateCcw },
  ],
  },
  {
  tieuDe: 'Quản lý đào tạo',
  muc: [
  { ma: 'lop-hoc', nhan: 'Lớp học', icon: ClipboardList },
  { ma: 'hoc-vien', nhan: 'Học viên', icon: Users },
  { ma: 'don-phep', nhan: 'Đơn xin nghỉ', icon: FileCheck2 },
  ],
  },
  {
  tieuDe: 'Tổ chức & Hệ thống',
  muc: [
  { ma: 'co-so', nhan: 'Cơ sở dạy học', icon: Building2 },
  { ma: 'truong-khoa', nhan: 'Trường & Khoa', icon: GraduationCap },
  ],
  },
  ];

export type KhongGianLamViec = 'quan-tri' | 'giang-day';

interface SidebarLecturerLayoutProps {
  moduleHienTai: MaModule;
  thuGon: boolean;
  moTrenMobile: boolean;
  tenTruong?: string | null;
  laAdmin?: boolean;
  khongGian?: KhongGianLamViec;
  onDoiKhongGian?: (kg: KhongGianLamViec) => void;
  onChonModule: (ma: MaModule) => void;
  onToggleThuGon: () => void;
  onDongMobile: () => void;
  onDangXuat: () => void;
}

export const SidebarLecturerLayout: React.FC<SidebarLecturerLayoutProps> = React.memo(({
  moduleHienTai,
  thuGon,
  moTrenMobile,
  tenTruong,
  laAdmin = false,
  khongGian = 'giang-day',
  onDoiKhongGian,
  onChonModule,
  onToggleThuGon,
  onDongMobile,
  onDangXuat,
}) => {
  const danhSachNhom =
    laAdmin && khongGian === 'quan-tri'
      ? NHOM_DIEU_HUONG_QUAN_TRI
      : NHOM_DIEU_HUONG_GIANG_DAY;

  const renderNoiDung = (laMobileDrawer: boolean) => {
    const dangThuGon = !laMobileDrawer && thuGon;
    return (
      <div className="flex h-full flex-col bg-[#fbfcfd]">
        {/* Header logo */}
        <div
          className={`flex h-14 flex-shrink-0 items-center border-b border-slate-200/80 px-4 ${dangThuGon ? 'justify-center' : 'justify-between'
            }`}
        >
          <button
            type="button"
            onClick={() => {
              onChonModule(laAdmin && khongGian === 'quan-tri' ? 'giang-vien' : 'trang-chu');
              if (laMobileDrawer) onDongMobile();
            }}
            className="flex items-center gap-2.5 focus-visible:outline-none"
          >
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#0068ff] text-sm font-extrabold text-white">
              Z
            </span>
            {!dangThuGon && (
              <div className="text-left leading-tight">
                <span className="block text-[15px] font-bold tracking-[-0.02em] text-slate-900">
                  Z-Attend
                </span>
                <span className="block text-[11px] text-slate-500">
                  {laAdmin
                    ? khongGian === 'quan-tri'
                      ? 'Quản trị hệ thống'
                      : 'Admin · Giảng dạy'
                    : 'Giảng viên'}
                </span>
              </div>
            )}
          </button>

          {laMobileDrawer && (
            <button
              type="button"
              onClick={onDongMobile}
              aria-label="Đóng menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Bộ chuyển không gian Quản trị / Giảng dạy dành riêng cho Admin */}
        {laAdmin && !dangThuGon && onDoiKhongGian && (
          <div className="border-b border-slate-200/80 px-3 py-2.5">
            <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  onDoiKhongGian('quan-tri');
                  if (laMobileDrawer) onDongMobile();
                }}
                className={`rounded-md py-1.5 transition-colors ${khongGian === 'quan-tri'
                    ? 'bg-white text-[#0068ff] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Quản trị
              </button>
              <button
                type="button"
                onClick={() => {
                  onDoiKhongGian('giang-day');
                  if (laMobileDrawer) onDongMobile();
                }}
                className={`rounded-md py-1.5 transition-colors ${khongGian === 'giang-day'
                    ? 'bg-white text-[#0068ff] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Giảng dạy
              </button>
            </div>
          </div>
        )}

        {/* Danh sách nhóm điều hướng theo không gian vai trò */}
        <nav
          aria-label="Menu chức năng chính"
          className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        >
            {
              danhSachNhom.map((nhom) => (
                <div key={nhom.tieuDe}>
                  {!dangThuGon && (
                    <p className="mb-1.5 px-2.5 text-xs font-medium text-slate-400">
                      {nhom.tieuDe}
                    </p>
                  )}
                  <div className="space-y-0.5">
                    {nhom.muc.map((item) => {
                      const IconComp = item.icon;
                      const dangChon = moduleHienTai === item.ma;
                      return (
                        <button
                          key={item.ma}
                          type="button"
                          title={dangThuGon ? item.nhan : undefined}
                          onClick={() => {
                            onChonModule(item.ma);
                            if (laMobileDrawer) onDongMobile();
                          }}
                          aria-current={dangChon ? 'page' : undefined}
                          className={`relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${dangThuGon ? 'justify-center' : ''
                            } ${dangChon
                              ? 'bg-[#0068ff]/[0.08] font-semibold text-[#0068ff]'
                              : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
                            }`}
                        >
                          <IconComp
                            size={17}
                            className={dangChon ? 'text-[#0068ff]' : 'text-slate-400'}
                          />
                          {!dangThuGon && <span className="truncate">{item.nhan}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            }
        </nav>

        {/* Chân Sidebar: Trường công tác + Thu gọn + Đăng xuất */}
        <div className="flex-shrink-0 space-y-2 border-t border-slate-200 p-3">
          {!dangThuGon && tenTruong && (
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <p className="text-[11px] font-medium text-slate-400">Đơn vị công tác</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-slate-700" title={tenTruong}>
                {tenTruong}
              </p>
            </div>
          )}

          <div className={`flex items-center gap-1.5 ${dangThuGon ? 'flex-col' : ''}`}>
            {!laMobileDrawer && (
              <button
                type="button"
                onClick={onToggleThuGon}
                title={dangThuGon ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                {dangThuGon ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                {!dangThuGon && <span>Thu gọn</span>}
              </button>
            )}
            <button
              type="button"
              onClick={onDangXuat}
              title="Đăng xuất"
              className={`flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 ${laMobileDrawer ? 'w-full' : ''
                }`}
            >
              <LogOut size={15} />
              {laMobileDrawer && <span>Đăng xuất</span>}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop fixed left sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-slate-200 transition-[width] duration-200 md:block ${thuGon ? 'w-[72px]' : 'w-64'
          }`}
      >
        {renderNoiDung(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {moTrenMobile && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onDongMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-xl">
            {renderNoiDung(true)}
          </aside>
        </div>
      )}
    </>
  );
});
