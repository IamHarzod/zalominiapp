import React from 'react';
import type { MaModule } from './LuoiChucNang';

interface ChanTrangProps {
  tenTruong?: string | null;
  isMockMode: boolean;
  onChonModule: (ma: MaModule) => void;
}

const LIEN_KET_NHANH: Array<{ ma: MaModule; nhan: string }> = [
  { ma: 'diem-danh', nhan: 'Điểm danh QR' },
  { ma: 'lop-hoc', nhan: 'Lớp học phần' },
  { ma: 'hoc-vien', nhan: 'Học viên' },
  { ma: 'lich-day', nhan: 'Lịch dạy' },
  { ma: 'hoc-bu', nhan: 'Học bù' },
  { ma: 'co-so', nhan: 'Cơ sở dạy học' },
  { ma: 'truong-khoa', nhan: 'Trường & Khoa' },
];

export const ChanTrang: React.FC<ChanTrangProps> = ({
  tenTruong,
  isMockMode,
  onChonModule,
}) => {
  return (
    <footer className="mt-auto border-t border-slate-200/90 bg-white pb-20 md:pb-0">
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Cột 1: Giới thiệu Z-Attend & Đơn vị công tác */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0068ff] text-xs font-extrabold text-white">
                Z
              </span>
              <span className="text-[15px] font-bold tracking-[-0.02em] text-slate-900">
                Z-Attend
              </span>
            </div>
            <p className="mt-2.5 max-w-sm text-[13px] leading-relaxed text-slate-500">
              Hệ thống quản lý điểm danh QR động và xác thực GPS dành cho giảng viên, đồng bộ trực tiếp với Zalo Mini App sinh viên.
            </p>
            {tenTruong && (
              <p className="mt-2 text-xs font-medium text-slate-600">
                Đơn vị công tác: {tenTruong}
              </p>
            )}
          </div>

          {/* Cột 2: Liên kết nhanh các phân hệ chính */}
          <div className="md:col-span-4">
            <p className="text-[13px] font-semibold text-slate-900">
              Phân hệ chính
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] text-slate-600">
              {LIEN_KET_NHANH.map((item) => (
                <li key={item.ma}>
                  <button
                    type="button"
                    onClick={() => onChonModule(item.ma)}
                    className="transition-colors hover:text-[#0068ff]"
                  >
                    {item.nhan}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 3: Trạng thái hệ thống & Múi giờ */}
          <div className="md:col-span-3">
            <p className="text-[13px] font-semibold text-slate-900">
              Trạng thái hệ thống
            </p>
            <div className="mt-3 space-y-2 text-[13px] text-slate-600">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isMockMode ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                <span>
                  {isMockMode ? 'Chế độ xem trước (Mock)' : 'Máy chủ API trực tuyến'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Múi giờ chuẩn: Asia/Ho_Chi_Minh (UTC+7)
              </p>
              <p className="text-xs text-slate-500">
                Phiên bản cổng giảng viên: v1.0.0
              </p>
            </div>
          </div>
        </div>

        {/* Thanh bản quyền phía dưới */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 text-xs text-slate-500">
          <p>© 2026 Z-Attend. Nền tảng quản lý chuyên cần dành cho giảng viên.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onChonModule('don-phep')}
              className="hover:text-slate-800"
            >
              Đơn xin nghỉ
            </button>
            <button
              type="button"
              onClick={() => onChonModule('ca-nhan')}
              className="hover:text-slate-800"
            >
              Hồ sơ cá nhân
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
