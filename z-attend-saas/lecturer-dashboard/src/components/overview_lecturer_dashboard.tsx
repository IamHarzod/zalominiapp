import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Users,
} from 'lucide-react';
import apiClient from '../services/api';
import { MOCK_CLASSROOMS, MOCK_LEAVE_REQUESTS } from '../data/mockData';

export type MaModule =
  | 'trang-chu'
  | 'diem-danh'
  | 'lop-hoc'
  | 'hoc-vien'
  | 'co-so'
  | 'lich-day'
  | 'hoc-bu'
  | 'truong-khoa'
  | 'giang-vien'
  | 'don-phep'
  | 'ca-nhan';

interface OverviewLecturerDashboardProps {
  isMockMode: boolean;
  tenGiangVien: string;
  tenTruong?: string | null;
  onChonModule: (ma: MaModule) => void;
}

const DANH_SACH_CHUC_NANG: Array<{
  ma: MaModule;
  ten: string;
  moTa: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    ma: 'diem-danh',
    ten: 'Điểm danh QR',
    moTa: 'Phát mã động và đối chiếu GPS',
    icon: CheckCircle2,
  },
  {
    ma: 'lop-hoc',
    ten: 'Lớp học',
    moTa: 'Danh sách lớp và dự báo AI',
    icon: ClipboardList,
  },
  {
    ma: 'hoc-vien',
    ten: 'Học viên',
    moTa: 'Danh bạ sinh viên và Excel',
    icon: Users,
  },
  {
    ma: 'lich-day',
    ten: 'Lịch dạy',
    moTa: 'Thời khóa biểu cố định theo thứ',
    icon: CalendarDays,
  },
  {
    ma: 'hoc-bu',
    ten: 'Học bù',
    moTa: 'Xếp ca bù cả lớp và cá nhân',
    icon: RotateCcw,
  },
  {
    ma: 'co-so',
    ten: 'Cơ sở dạy học',
    moTa: 'Điểm neo tọa độ phòng học',
    icon: Building2,
  },
  {
    ma: 'truong-khoa',
    ten: 'Trường và Khoa',
    moTa: 'Danh mục đơn vị đào tạo',
    icon: GraduationCap,
  },
];

const VN_DATE_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export const OverviewLecturerDashboard: React.FC<OverviewLecturerDashboardProps> = React.memo(({
  isMockMode,
  tenTruong,
  onChonModule,
}) => {
  const [lichHomNay, setLichHomNay] = useState<{
    ngayHomNay: string;
    thuTrongTuan: number;
    lichCoDinh: any[];
    lichHocBu: any[];
  } | null>(null);

  const [danhSachLop, setDanhSachLop] = useState<any[]>([]);
  const [danhSachCoSo, setDanhSachCoSo] = useState<any[]>([]);
  const [donChoDuyet, setDonChoDuyet] = useState<any[]>([]);
  const [soHocVien, setSoHocVien] = useState(0);

  useEffect(() => {
    if (isMockMode) {
      setDanhSachLop(MOCK_CLASSROOMS);
      setDonChoDuyet(MOCK_LEAVE_REQUESTS.filter((d: any) => d.status === 'PENDING'));
      setSoHocVien(124);
      return;
    }

    Promise.all([
      apiClient.get('/lich-day/hom-nay').catch(() => ({ data: { data: null } })),
      apiClient.get('/classrooms').catch(() => ({ data: { data: [] } })),
      apiClient.get('/hoc-vien').catch(() => ({ data: { data: [] } })),
      apiClient.get('/leave-requests').catch(() => ({ data: { data: [] } })),
      apiClient.get('/co-so-day-hoc').catch(() => ({ data: { data: [] } })),
    ]).then(([resLich, resLop, resHv, resDon, resCoSo]) => {
      setLichHomNay(resLich.data.data || null);
      setDanhSachLop(resLop.data.data || []);
      setSoHocVien((resHv.data.data || []).length);
      setDonChoDuyet(
        (resDon.data.data || []).filter((d: any) => d.status === 'PENDING'),
      );
      setDanhSachCoSo(resCoSo.data.data || []);
    });
  }, [isMockMode]);

  const ngayHienTaiText = useMemo(() => {
    try {
      return VN_DATE_FORMATTER.format(new Date());
    } catch {
      return '';
    }
  }, []);

  const tongCaHomNay =
    (lichHomNay?.lichCoDinh?.length || 0) + (lichHomNay?.lichHocBu?.length || 0);

  const chiSoTongQuan = [
    { nhan: 'Lớp học phần', giaTri: danhSachLop.length, ma: 'lop-hoc' as MaModule },
    { nhan: 'Học viên', giaTri: soHocVien, ma: 'hoc-vien' as MaModule },
    { nhan: 'Ca dạy hôm nay', giaTri: tongCaHomNay, ma: 'lich-day' as MaModule },
    {
      nhan: 'Đơn chờ duyệt',
      giaTri: donChoDuyet.length,
      ma: 'don-phep' as MaModule,
      canChuY: donChoDuyet.length > 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* VÙNG 1: Dải ngữ cảnh trang + Thanh chỉ số liền khối */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
              Bảng điều khiển học vụ
            </h1>
            <p className="mt-0.5 text-[13px] text-slate-500">
              <span className="capitalize">{ngayHienTaiText}</span>
              {tenTruong ? ` — ${tenTruong}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChonModule('lop-hoc')}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Quản lý lớp học
            </button>
            <button
              type="button"
              onClick={() => onChonModule('diem-danh')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0052cc]"
            >
              <Play size={13} /> Mở điểm danh QR
            </button>
          </div>
        </div>

        <section
          aria-label="Số liệu giảng dạy"
          className="grid grid-cols-2 divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/90 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {chiSoTongQuan.map((muc) => (
            <button
              key={muc.nhan}
              type="button"
              onClick={() => onChonModule(muc.ma)}
              className="flex flex-col items-start px-5 py-4 text-left transition-colors hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0068ff]"
            >
              <span className="text-[13px] font-medium text-slate-500">
                {muc.nhan}
              </span>
              <span
                className={`mt-1.5 text-2xl font-bold tracking-[-0.02em] tabular-nums ${
                  muc.canChuY ? 'text-[#0068ff]' : 'text-slate-900'
                }`}
              >
                {muc.giaTri}
              </span>
            </button>
          ))}
        </section>
      </div>

      {/* VÙNG 2 & VÙNG 3: Bố cục 2 cột rõ rệt (8/12 Chính + 4/12 Phụ) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* VÙNG 2 (Cột chính 8/12): Lịch hôm nay + Bảng lớp học + Đơn chờ duyệt */}
        <div className="space-y-6 lg:col-span-8">
          {/* Khối 2A: Lịch giảng dạy hôm nay */}
          <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Lịch giảng dạy hôm nay
              </h2>
              <button
                type="button"
                onClick={() => onChonModule('lich-day')}
                className="text-[13px] font-medium text-[#0068ff] hover:underline"
              >
                Xem lịch cả tuần
              </button>
            </div>

            {tongCaHomNay === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Không có ca dạy cố định hoặc học bù trong hôm nay
                </p>
                <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">
                  Khai báo khung giờ hàng tuần để mở điểm danh nhanh theo lịch, hoặc mở phiên QR trực tiếp.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChonModule('diem-danh')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0052cc]"
                  >
                    <Play size={13} /> Mở điểm danh QR
                  </button>
                  <button
                    type="button"
                    onClick={() => onChonModule('lich-day')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Plus size={13} /> Thêm lịch dạy
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {lichHomNay?.lichCoDinh.map((ca) => (
                  <div
                    key={ca.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="w-24 flex-shrink-0 text-[13px] font-semibold tabular-nums text-slate-700">
                        {String(ca.gioBatDau).slice(0, 5)} – {String(ca.gioKetThuc).slice(0, 5)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {ca.lopHoc?.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {ca.lopHoc?.code}, phòng {ca.maPhong || ca.lopHoc?.roomCode}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChonModule('diem-danh')}
                      className="flex-shrink-0 rounded-lg border border-[#0068ff]/25 bg-[#0068ff]/[0.06] px-3 py-1.5 text-xs font-semibold text-[#0068ff] transition-colors hover:bg-[#0068ff]/15"
                    >
                      Chiếu QR
                    </button>
                  </div>
                ))}
                {lichHomNay?.lichHocBu.map((buoi) => (
                  <div
                    key={buoi.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="w-24 flex-shrink-0 text-[13px] font-semibold tabular-nums text-[#0068ff]">
                        {String(buoi.gioBatDau).slice(0, 5)} – {String(buoi.gioKetThuc).slice(0, 5)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-[#0068ff]">
                            Học bù
                          </span>
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {buoi.lopHoc?.name}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {buoi.lopHoc?.code}, phòng {buoi.maPhong || buoi.lopHoc?.roomCode}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChonModule('hoc-bu')}
                      className="flex-shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Mở buổi bù
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Khối 2B: Bảng Lớp học phần đang phụ trách */}
          <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Lớp học phần đang phụ trách
              </h2>
              <button
                type="button"
                onClick={() => onChonModule('lop-hoc')}
                className="text-[13px] font-medium text-[#0068ff] hover:underline"
              >
                Xem tất cả ({danhSachLop.length})
              </button>
            </div>

            {danhSachLop.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-slate-500">
                Chưa có lớp học phần nào. Vào mục Lớp học để khởi tạo lớp đầu tiên.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">Mã lớp</th>
                      <th className="px-4 py-2.5">Tên học phần</th>
                      <th className="px-4 py-2.5">Phòng</th>
                      <th className="px-5 py-2.5 text-right">Sĩ số</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {danhSachLop.slice(0, 5).map((cls) => (
                      <tr
                        key={cls.id}
                        onClick={() => onChonModule('lop-hoc')}
                        className="cursor-pointer transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-3 font-semibold tabular-nums text-[#0068ff]">
                          {cls.code}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <span className="block truncate max-w-[260px]">{cls.name}</span>
                          {cls.khoaBoMon?.tenKhoa && (
                            <span className="text-xs font-normal text-slate-500">
                              {cls.khoaBoMon.tenKhoa}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{cls.roomCode}</td>
                        <td className="px-5 py-3 text-right font-medium tabular-nums text-slate-700">
                          {cls.enrollments?.length || 0} SV
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Khối 2C: Đơn xin nghỉ đang chờ duyệt (hiển thị ngay khi có đơn) */}
          {donChoDuyet.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
                <h2 className="text-[15px] font-semibold text-slate-900">
                  Đơn xin nghỉ chờ xét duyệt ({donChoDuyet.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onChonModule('don-phep')}
                  className="text-[13px] font-medium text-[#0068ff] hover:underline"
                >
                  Xử lý ngay
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {donChoDuyet.slice(0, 3).map((don) => (
                  <div
                    key={don.id}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {don.student?.fullName || 'Sinh viên'}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {don.reason || 'Đơn xin nghỉ phép'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChonModule('don-phep')}
                      className="flex-shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Xem đơn
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* VÙNG 3 (Cột phụ 4/12): Phân hệ quản lý + Hạ tầng Cơ sở GPS */}
        <div className="space-y-6 lg:col-span-4">
          <section
            aria-label="Phân hệ quản lý"
            className="overflow-hidden rounded-xl border border-slate-200/90 bg-white"
          >
            <div className="border-b border-slate-200/80 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Phân hệ quản lý
              </h2>
            </div>

            {/* Mobile 3-col compact grid */}
            <div className="grid grid-cols-3 gap-2 p-3 lg:hidden">
              {DANH_SACH_CHUC_NANG.map((muc) => {
                const IconComp = muc.icon;
                return (
                  <button
                    key={muc.ma}
                    type="button"
                    onClick={() => onChonModule(muc.ma)}
                    className="flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white px-2 py-3.5 text-center transition-colors hover:border-[#0068ff]/40 hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <IconComp size={18} />
                    </span>
                    <span className="mt-2 text-xs font-semibold text-slate-800">
                      {muc.ten}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Desktop restrained list */}
            <div className="hidden divide-y divide-slate-100 lg:block">
              {DANH_SACH_CHUC_NANG.map((muc) => {
                const IconComp = muc.icon;
                return (
                  <button
                    key={muc.ma}
                    type="button"
                    onClick={() => onChonModule(muc.ma)}
                    className="group flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0068ff]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-[#0068ff]/10 group-hover:text-[#0068ff]">
                        <IconComp size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-slate-900">
                          {muc.ten}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {muc.moTa}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      size={15}
                      className="flex-shrink-0 text-slate-300 transition-colors group-hover:text-slate-500"
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Khối 3B: Cơ sở GPS & Trạng thái hệ thống */}
          <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Cơ sở dạy học (GPS)
              </h2>
              <button
                type="button"
                onClick={() => onChonModule('co-so')}
                className="text-xs font-medium text-[#0068ff] hover:underline"
              >
                Thiết lập
              </button>
            </div>

            {danhSachCoSo.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Chưa có cơ sở GPS nào được lưu cho trường của bạn. Thiết lập điểm neo GPS giúp mở ca điểm danh nhanh và chính xác hơn.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {danhSachCoSo.slice(0, 3).map((cs) => (
                  <li
                    key={cs.id}
                    className="flex items-start justify-between gap-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-700">
                      <MapPin size={13} className="flex-shrink-0 text-slate-400" />
                      <span className="truncate">{cs.tenCoSo}</span>
                    </span>
                    <span className="flex-shrink-0 tabular-nums text-slate-500">
                      R = {cs.banKinhMacDinh} m
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>Trạng thái đồng bộ</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isMockMode ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
                {isMockMode ? 'Mock' : 'Trực tuyến'}
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});
