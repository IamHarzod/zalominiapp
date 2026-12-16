import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronRight,
  FileCheck2,
  Menu,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { MaModule } from './overview_lecturer_dashboard';
import { THONG_TIN_TRANG } from './sidebar_lecturer_layout';
import { SearchableSelectDropdown } from './searchable_select_dropdown';

interface HeaderLecturerLayoutProps {
  moduleHienTai: MaModule;
  lecturer: any;
  lecturerName: string;
  lecturerInitial: string;
  isMockMode: boolean;
  danhSachLop: any[];
  danhSachTruong: any[];
  truongLocId: string;
  donChoDuyet: any[];
  onDoiTruongLoc: (truongId: string) => void;
  onMoMenuMobile: () => void;
  onChonModule: (ma: MaModule) => void;
}

const TAT_CA_MODULE = Object.values(THONG_TIN_TRANG);

export const HeaderLecturerLayout: React.FC<HeaderLecturerLayoutProps> = React.memo(({
  moduleHienTai,
  lecturer,
  lecturerName,
  lecturerInitial,
  isMockMode,
  danhSachLop,
  danhSachTruong,
  truongLocId,
  donChoDuyet,
  onDoiTruongLoc,
  onMoMenuMobile,
  onChonModule,
}) => {
  const [tuKhoa, setTuKhoa] = useState('');
  const deferredTuKhoa = useDeferredValue(tuKhoa);
  const [moGoiY, setMoGoiY] = useState(false);
  const [moThongBao, setMoThongBao] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const notifBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moGoiY && !moThongBao) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setMoGoiY(false);
      }
      if (notifBoxRef.current && !notifBoxRef.current.contains(target)) {
        setMoThongBao(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [moGoiY, moThongBao]);

  const ketQuaTimKiem = useMemo(() => {
    const q = deferredTuKhoa.trim().toLowerCase();
    if (!q) {
      return {
        modules: TAT_CA_MODULE.slice(0, 5),
        lops: danhSachLop.slice(0, 3),
      };
    }
    const modules = TAT_CA_MODULE.filter(
      (m) =>
        m.ten.toLowerCase().includes(q) || m.moTaNgan.toLowerCase().includes(q),
    ).slice(0, 5);
    const lops = danhSachLop
      .filter(
        (c) =>
          String(c.code || '').toLowerCase().includes(q) ||
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.roomCode || '').toLowerCase().includes(q),
      )
      .slice(0, 4);
    return { modules, lops };
  }, [deferredTuKhoa, danhSachLop]);

  const truongOptions = useMemo(
    () => [
      { value: '', label: 'Tất cả các trường' },
      ...danhSachTruong.map((t) => ({
        value: t.id,
        label: t.maTruong,
        subLabel: t.tenTruong,
      })),
    ],
    [danhSachTruong],
  );

  const thongTinTrang = THONG_TIN_TRANG[moduleHienTai];

  return (
    <header className="sticky top-0 z-20 flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      {/* Trái: Nút menu Mobile + Breadcrumb đường dẫn */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onMoMenuMobile}
          aria-label="Mở menu điều hướng"
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:hidden"
        >
          <Menu size={20} />
        </button>

        <nav aria-label="Đường dẫn trang" className="flex min-w-0 items-center gap-1.5 text-sm">
          <button
            type="button"
            onClick={() => onChonModule('trang-chu')}
            className="hidden text-slate-500 transition-colors hover:text-slate-900 sm:inline"
          >
            Z-Attend
          </button>
          <ChevronRight size={14} className="hidden flex-shrink-0 text-slate-300 sm:inline" />
          <span className="truncate font-semibold text-slate-900">
            {thongTinTrang.ten}
          </span>
        </nav>
      </div>

      {/* Giữa: Ô tìm kiếm nhanh (Lớp học & Phân hệ) */}
      <div ref={searchBoxRef} className="relative hidden max-w-md flex-1 lg:block">
        <Search
          size={15}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={tuKhoa}
          onFocus={() => setMoGoiY(true)}
          onChange={(e) => {
            setTuKhoa(e.target.value);
            setMoGoiY(true);
          }}
          placeholder="Tìm lớp học phần, phòng học hoặc phân hệ…"
          className="w-full rounded-lg border border-slate-200 bg-slate-50/80 py-1.5 pr-8 pl-9 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0068ff] focus:bg-white focus:outline-none"
        />
        {tuKhoa && (
          <button
            type="button"
            onClick={() => setTuKhoa('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X size={14} />
          </button>
        )}

        {moGoiY && (
          <div className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            {ketQuaTimKiem.modules.length === 0 && ketQuaTimKiem.lops.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                Không tìm thấy kết quả phù hợp cho “{tuKhoa}”.
              </p>
            ) : (
              <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                {ketQuaTimKiem.lops.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                      Lớp học phần
                    </p>
                    {ketQuaTimKiem.lops.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          onChonModule('lop-hoc');
                          setMoGoiY(false);
                          setTuKhoa('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-slate-50"
                      >
                        <span className="truncate font-medium text-slate-900">
                          {cls.code} — {cls.name}
                        </span>
                        <span className="ml-2 flex-shrink-0 text-xs text-slate-400">
                          {cls.roomCode}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {ketQuaTimKiem.modules.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                      Phân hệ chức năng
                    </p>
                    {ketQuaTimKiem.modules.map((m) => (
                      <button
                        key={m.ma}
                        type="button"
                        onClick={() => {
                          onChonModule(m.ma);
                          setMoGoiY(false);
                          setTuKhoa('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-slate-50"
                      >
                        <span className="font-medium text-slate-900">{m.ten}</span>
                        <span className="ml-3 truncate text-xs text-slate-400">
                          {m.moTaNgan}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Phải: Lọc nhanh theo Trường + Thông báo đơn phép + Mở QR nhanh + Tài khoản */}
      <div className="flex flex-shrink-0 items-center gap-2">
        {danhSachTruong.length > 0 && (
          <SearchableSelectDropdown
            compact
            className="hidden w-[190px] md:block"
            value={truongLocId}
            placeholder="Tất cả các trường"
            options={truongOptions}
            onChange={onDoiTruongLoc}
          />
        )}

        {isMockMode && (
          <span className="hidden rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 xl:inline">
            Mock Preview
          </span>
        )}

        {/* Nút chuông Thông báo */}
        <div ref={notifBoxRef} className="relative">
          <button
            type="button"
            onClick={() => setMoThongBao((prev) => !prev)}
            aria-label="Thông báo đơn xin nghỉ"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Bell size={17} />
            {donChoDuyet.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0068ff] px-1 text-[10px] font-bold text-white tabular-nums">
                {donChoDuyet.length}
              </span>
            )}
          </button>

          {moThongBao && (
            <div className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-[13px] font-semibold text-slate-900">
                  Đơn xin nghỉ chờ duyệt ({donChoDuyet.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMoThongBao(false);
                    onChonModule('don-phep');
                  }}
                  className="text-xs font-medium text-[#0068ff] hover:underline"
                >
                  Xem tất cả
                </button>
              </div>
              {donChoDuyet.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">
                  Hiện không có đơn xin nghỉ nào đang chờ xét duyệt.
                </p>
              ) : (
                <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {donChoDuyet.slice(0, 5).map((don) => (
                    <button
                      key={don.id}
                      type="button"
                      onClick={() => {
                        setMoThongBao(false);
                        onChonModule('don-phep');
                      }}
                      className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <FileCheck2 size={15} className="mt-0.5 flex-shrink-0 text-[#0068ff]" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-slate-900">
                          {don.student?.fullName || 'Sinh viên'}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {don.reason || 'Đơn xin nghỉ phép có minh chứng'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Nút Mở điểm danh QR */}
        {moduleHienTai !== 'diem-danh' && (
          <button
            type="button"
            onClick={() => onChonModule('diem-danh')}
            className="hidden items-center gap-1.5 rounded-lg bg-[#0068ff] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0052cc] sm:inline-flex"
          >
            <Play size={13} /> Mở điểm danh QR
          </button>
        )}

        {/* Cụm Tài khoản (Tên + Trường công tác) */}
        <button
          type="button"
          onClick={() => onChonModule('ca-nhan')}
          title="Chỉnh sửa thông tin cá nhân"
          className={`flex items-center gap-2.5 rounded-lg border px-2 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${
            moduleHienTai === 'ca-nhan'
              ? 'border-[#0068ff] bg-[#0068ff]/5'
              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0068ff] text-xs font-bold text-white">
            {lecturer?.avatarUrl ? (
              <img
                src={lecturer.avatarUrl}
                alt={lecturerName}
                width={32}
                height={32}
                className="h-full w-full object-cover"
              />
            ) : (
              lecturerInitial
            )}
          </span>
          <div className="hidden max-w-[170px] leading-tight md:block">
            <span className="block truncate text-[13px] font-semibold text-slate-900">
              {lecturerName}
            </span>
            <span className="block truncate text-[11px] text-slate-500">
              {lecturer?.schoolName || 'Giảng viên Z-Attend'}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
});
