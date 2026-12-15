import React from 'react';
import { CalendarDays, FileCheck2, Home, User } from 'lucide-react';
import type { MaModule } from './overview_lecturer_dashboard';

interface BottomNavLecturerLayoutProps {
  moduleHienTai: MaModule;
  onChonModule: (ma: MaModule) => void;
}

const CAC_TAB: Array<{
  ma: MaModule;
  nhan: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { ma: 'trang-chu', nhan: 'Trang chủ', icon: Home },
  { ma: 'lich-day', nhan: 'Lịch dạy', icon: CalendarDays },
  { ma: 'don-phep', nhan: 'Đơn phép', icon: FileCheck2 },
  { ma: 'ca-nhan', nhan: 'Cá nhân', icon: User },
];

export const BottomNavLecturerLayout: React.FC<BottomNavLecturerLayoutProps> = ({
  moduleHienTai,
  onChonModule,
}) => {
  return (
    <nav
      aria-label="Điều hướng di động"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-4">
        {CAC_TAB.map((tab) => {
          const IconComp = tab.icon;
          const dangChon =
            moduleHienTai === tab.ma ||
            (tab.ma === 'trang-chu' &&
              ['diem-danh', 'lop-hoc', 'hoc-vien', 'co-so', 'hoc-bu', 'truong-khoa'].includes(
                moduleHienTai,
              ));
          return (
            <button
              key={tab.ma}
              type="button"
              onClick={() => onChonModule(tab.ma)}
              aria-current={dangChon ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[12px] font-medium transition-colors ${
                dangChon ? 'text-[#0068ff]' : 'text-slate-500'
              }`}
            >
              <IconComp size={20} />
              <span>{tab.nhan}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
