import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Header,
  Icon,
  Input,
  Page,
  Text,
  useSnackbar,
} from 'zmp-ui';
import { useSetAtom } from 'jotai';
import { myClassesAtom } from '@/state/auth.state';
import apiService from '@/services/api.service';

interface ClassItem {
  id: string;
  code: string;
  name: string;
  roomCode: string;
  lecturerName: string;
  tenKhoa?: string | null;
  laMonChung?: boolean;
  totalSessions: number;
  isEnrolled?: boolean;
}

interface HoSoItem {
  id: string;
  maSinhVien: string;
  laMacDinh: boolean;
  truongHoc?: { maTruong: string; tenTruong: string } | null;
  khoaBoMon?: { maKhoa: string; tenKhoa: string } | null;
}

export default function ClassesPage() {
  const [danhSachHoSo, setDanhSachHoSo] = useState<HoSoItem[]>([]);
  const [hoSoDangChonId, setHoSoDangChonId] = useState<string>('');
  const [enrolledRaw, setEnrolledRaw] = useState<ClassItem[]>([]);
  const [availableRaw, setAvailableRaw] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const setMyClasses = useSetAtom(myClassesAtom);
  const { openSnackbar } = useSnackbar();

  // Tải danh sách hồ sơ học tập (Văn bằng chính + Song bằng / Văn bằng 2)
  useEffect(() => {
    apiService
      .get('/ho-so-sinh-vien')
      .then((res) => {
        const list: HoSoItem[] = res.data.data || [];
        // Đưa hồ sơ mặc định (Văn bằng chính) lên Tab 1
        const sorted = [...list].sort(
          (a, b) => Number(b.laMacDinh) - Number(a.laMacDinh),
        );
        setDanhSachHoSo(sorted);
        if (sorted.length > 0) {
          setHoSoDangChonId(sorted[0].id);
        } else {
          taiDanhSachLop('');
        }
      })
      .catch(() => {
        taiDanhSachLop('');
      });
  }, []);

  const taiDanhSachLop = async (hoSoId: string) => {
    setLoading(true);
    try {
      const params = hoSoId ? { hoSoId } : undefined;
      const [resMy, resAvail, resAllMy] = await Promise.all([
        apiService.get('/attendance/my-classes', { params }),
        apiService.get('/attendance/available-classes', { params }),
        hoSoId
          ? apiService
              .get('/attendance/my-classes')
              .catch(() => null)
          : Promise.resolve(null),
      ]);
      const myList: ClassItem[] = resMy.data.data || [];
      const availList: ClassItem[] = resAvail.data.data || [];
      const myIds = new Set(myList.map((c) => c.id));

      setEnrolledRaw(myList);
      setAvailableRaw(availList.filter((c) => !myIds.has(c.id) && !c.isEnrolled));

      // Đồng bộ danh sách lớp đã đăng ký (tất cả văn bằng) cho tab Xin nghỉ & Trang chủ
      setMyClasses(resAllMy ? resAllMy.data.data || [] : myList);
    } catch {
      openSnackbar({
        text: 'Không thể tải danh sách lớp học phần.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hoSoDangChonId) {
      taiDanhSachLop(hoSoDangChonId);
    }
  }, [hoSoDangChonId]);

  const hoSoDangChon = useMemo(
    () => danhSachHoSo.find((h) => h.id === hoSoDangChonId) || null,
    [danhSachHoSo, hoSoDangChonId],
  );

  const handleEnroll = async (cls: ClassItem) => {
    setEnrollingId(cls.id);
    try {
      const res = await apiService.post('/attendance/enroll', {
        classId: cls.id,
        hoSoId: hoSoDangChonId || undefined,
      });
      await taiDanhSachLop(hoSoDangChonId);
      openSnackbar({
        text: res.data.data?.message || `Đã đăng ký lớp ${cls.name}`,
        type: 'success',
      });
    } catch (err: any) {
      openSnackbar({
        text: err?.response?.data?.message || 'Đăng ký lớp thất bại.',
        type: 'error',
      });
    } finally {
      setEnrollingId(null);
    }
  };

  const deferredKeyword = useDeferredValue(keyword);

  const { enrolledClasses, availableClasses } = useMemo(() => {
    const q = deferredKeyword.trim().toLowerCase();
    const match = (c: ClassItem) =>
      !q ||
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.lecturerName.toLowerCase().includes(q);

    return {
      enrolledClasses: enrolledRaw.filter(match),
      availableClasses: availableRaw.filter(match),
    };
  }, [enrolledRaw, availableRaw, deferredKeyword]);

  return (
    <Page className="bg-[#f8fafc] pb-28">
      <Header
        title="Lớp học phần"
        showBackIcon={false}
        className="zaui-header-white"
      />

      <Box
        className="space-y-4"
        style={{
          paddingTop:
            'calc(var(--zaui-safe-area-inset-top, env(safe-area-inset-top, 0px)) + 52px)',
        }}
      >
        {/* Thanh Tab tách biệt Văn bằng chính và Song bằng / Văn bằng 2 (chỉ hiện khi có >= 2 hồ sơ) */}
        {danhSachHoSo.length > 1 && (
          <Box className="border-b border-slate-200 bg-white px-4 pt-2.5 pb-2">
            <Box
              role="tablist"
              aria-label="Chọn hồ sơ học tập"
              className="flex gap-2 overflow-x-auto pb-0.5"
            >
              {danhSachHoSo.map((hs, idx) => {
                const dangChon = hs.id === hoSoDangChonId;
                const maHienThi =
                  hs.khoaBoMon?.maKhoa ||
                  hs.truongHoc?.maTruong ||
                  hs.maSinhVien;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    role="tab"
                    aria-selected={dangChon}
                    onClick={() => setHoSoDangChonId(hs.id)}
                    className={`zattend-pressable flex-shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${
                      dangChon
                        ? 'bg-[#0068ff] text-white hover:bg-[#0052cc]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                  >
                    {idx === 0 ? 'Văn bằng chính · ' : 'VB2 · '}
                    <span translate="no">{maHienThi}</span>
                  </button>
                );
              })}
            </Box>
          </Box>
        )}

        {/* Thanh tìm kiếm + thông tin Trường/Khoa của hồ sơ đang xem */}
        <Box className="border-b border-slate-200 bg-white px-4 py-3">
          {hoSoDangChon && (
            <Text className="mb-2 truncate text-xs text-slate-500">
              {hoSoDangChon.truongHoc?.tenTruong}
              {hoSoDangChon.khoaBoMon?.tenKhoa
                ? ` · ${hoSoDangChon.khoaBoMon.tenKhoa}`
                : ''}{' '}
              (
              <span translate="no" className="tabular-nums">
                {hoSoDangChon.maSinhVien}
              </span>
              )
            </Text>
          )}
          <Input.Search
            name="classSearch"
            aria-label="Tìm kiếm lớp học phần"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Tìm mã lớp, tên môn học hoặc giảng viên…"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            clearable
          />
        </Box>

        {loading ? (
          <Box
            aria-live="polite"
            className="border-y border-slate-200 bg-white px-4 py-10 text-center"
          >
            <Text className="text-sm text-slate-500">
              Đang tải danh sách lớp học phần…
            </Text>
          </Box>
        ) : (
          <>
            {/* Khu vực 1: Lớp đã đăng ký của Văn bằng đang chọn */}
            <Box>
              <Box className="mb-2 px-4">
                <Text.Title
                  size="small"
                  className="tabular-nums font-semibold tracking-[-0.01em] text-slate-900"
                >
                  Lớp của tôi ({enrolledClasses.length})
                </Text.Title>
              </Box>

              {enrolledClasses.length === 0 ? (
                <Box className="border-y border-slate-200 bg-white px-4 py-6 text-center">
                  <Text className="text-sm leading-relaxed text-slate-500">
                    {deferredKeyword.trim()
                      ? `Không tìm thấy lớp đã đăng ký nào khớp với “${deferredKeyword.trim()}”.`
                      : 'Bạn chưa đăng ký lớp học phần nào thuộc chương trình này. Chọn lớp bên dưới để điểm danh và gửi đơn xin nghỉ phép.'}
                  </Text>
                </Box>
              ) : (
                <Box className="divide-y divide-slate-100 border-y border-slate-200 bg-white">
                  {enrolledClasses.map((cls) => (
                    <Box key={cls.id} className="zattend-reveal-up px-4 py-3.5">
                      <Box className="flex items-center justify-between gap-2">
                        <Text
                          translate="no"
                          className="text-[13px] font-semibold text-[#0068ff]"
                        >
                          {cls.code}
                        </Text>
                        <span className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700">
                          <Icon
                            icon="zi-check-circle-solid"
                            size={14}
                            aria-hidden="true"
                          />
                          Đã ghi danh
                        </span>
                      </Box>
                      <Text className="mt-0.5 break-words text-sm font-semibold text-slate-900">
                        {cls.name}
                      </Text>
                      <Box className="tabular-nums mt-1 flex items-center justify-between gap-2 text-[13px] text-slate-500">
                        <span className="min-w-0 truncate">
                          GV. {cls.lecturerName}
                        </span>
                        <span className="flex-shrink-0">
                          Phòng <span translate="no">{cls.roomCode}</span> (
                          {cls.totalSessions} buổi)
                        </span>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>

            {/* Khu vực 2: Lớp mở đăng ký đúng Khoa/Ngành của Văn bằng đang chọn */}
            <Box>
              <Box className="mb-2 px-4">
                <Text.Title
                  size="small"
                  className="tabular-nums font-semibold tracking-[-0.01em] text-slate-900"
                >
                  Lớp đang mở đăng ký ({availableClasses.length})
                </Text.Title>
              </Box>

              {availableClasses.length === 0 ? (
                <Box className="border-y border-slate-200 bg-white px-4 py-6 text-center">
                  <Text className="text-sm text-slate-500">
                    {deferredKeyword.trim()
                      ? `Không tìm thấy lớp đang mở nào khớp với “${deferredKeyword.trim()}”.`
                      : enrolledRaw.length === 0
                        ? 'Hiện chưa có lớp học phần nào mở cho Khoa / Ngành này.'
                        : 'Bạn đã đăng ký tất cả các lớp đang mở của Khoa / Ngành này.'}
                  </Text>
                </Box>
              ) : (
                <Box className="divide-y divide-slate-100 border-y border-slate-200 bg-white">
                  {availableClasses.map((cls) => (
                    <Box
                      key={cls.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <Box className="min-w-0 flex-1">
                        <Box className="flex min-w-0 items-center gap-1.5">
                          <Text
                            translate="no"
                            className="flex-shrink-0 text-[13px] font-semibold text-slate-500"
                          >
                            {cls.code}
                          </Text>
                          <span className="min-w-0 truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {cls.laMonChung
                              ? 'Môn chung'
                              : cls.tenKhoa || 'Chuyên ngành'}
                          </span>
                        </Box>
                        <Text className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                          {cls.name}
                        </Text>
                        <Text className="tabular-nums mt-0.5 truncate text-[13px] text-slate-500">
                          GV. {cls.lecturerName} — Phòng{' '}
                          <span translate="no">{cls.roomCode}</span> (
                          {cls.totalSessions} buổi)
                        </Text>
                      </Box>
                      <Button
                        size="small"
                        loading={enrollingId === cls.id}
                        aria-label={`Đăng ký lớp ${cls.name}`}
                        onClick={() => handleEnroll(cls)}
                        className="zattend-pressable flex-shrink-0 rounded-lg bg-[#0068ff] px-3.5 text-[13px] font-semibold text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
                      >
                        Đăng ký
                      </Button>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          </>
        )}
      </Box>
    </Page>
  );
}
