import React from 'react';
import type { MaModule } from './overview_lecturer_dashboard';

interface FooterLecturerLayoutProps {
  tenTruong?: string | null;
  isMockMode: boolean;
  onChonModule: (ma: MaModule) => void;
}

const LIEN_KET_NHANH: Array<{ ma: MaModule; nhan: string }> = [
  { ma: 'diem-danh', nhan: 'Điểm danh' },
  { ma: 'lop-hoc', nhan: 'Lớp học' },
  { ma: 'lich-day', nhan: 'Lịch dạy' },
  { ma: 'truong-khoa', nhan: 'Trường & Khoa' },
  { ma: 'don-phep', nhan: 'Đơn phép' },
];

export const FooterLecturerLayout: React.FC<FooterLecturerLayoutProps> = ({
  tenTruong,
  isMockMode,
  onChonModule,
}) => {
  return (
          <footer className="mt-auto border-t border-slate-200/90 bg-white pb-16 md:pb-0">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5 text-xs text-slate-500 sm:px-6 lg:px-8">
              {/* Trái: Bản quyền & đơn vị */}
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">Z-Attend</span>
                <span>© 2026</span>
                {tenTruong && (
                  <span className="hidden max-w-[260px] truncate text-slate-400 xl:inline">
                    — {tenTruong}
                  </span>
                )}
              </div>

                  {/* Giữa: Liên kết nhanh gọn 1 hàng */}
                  <nav aria-label="Liên kết chân trang" className="hidden items-center gap-4 md:flex">
                    {LIEN_KET_NHANH.map((item) => (
            <button
              key={item.ma}
              type="button"
              onClick={() => onChonModule(item.ma)}
              className="transition-colors hover:text-[#0068ff]"
            >
              {item.nhan}
            </button>
          ))}
              </nav>

              {/* Phải: Trạng thái & phiên bản */}
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${isMockMode ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                  />
                  {isMockMode ? 'Mock' : 'Trực tuyến'}
                </span>
                <span className="text-slate-300">|</span>
                <span>UTC+7</span>
                <span className="text-slate-300">|</span>
                <span>v1.0.0</span>
              </div>
            </div>
          </footer>
          );
};
