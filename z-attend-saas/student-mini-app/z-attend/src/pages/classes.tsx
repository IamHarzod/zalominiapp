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
  totalSessions: number;
  isEnrolled: boolean;
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const setMyClasses = useSetAtom(myClassesAtom);
  const { openSnackbar } = useSnackbar();

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const res = await apiService.get('/attendance/available-classes');
      const list: ClassItem[] = res.data.data || [];
      setClasses(list);
      setMyClasses(
        list
          .filter((c) => c.isEnrolled)
          .map(({ isEnrolled: _ignored, ...rest }) => rest),
      );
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
    fetchClasses();
  }, []);

  const handleEnroll = async (cls: ClassItem) => {
    setEnrollingId(cls.id);
    try {
      const res = await apiService.post('/attendance/enroll', {
        classId: cls.id,
      });
      setClasses((prev) => {
        const updated = prev.map((c) =>
          c.id === cls.id ? { ...c, isEnrolled: true } : c,
        );
        setMyClasses(
          updated
            .filter((c) => c.isEnrolled)
            .map(({ isEnrolled: _ignored, ...rest }) => rest),
        );
        return updated;
      });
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
    const enrolled: ClassItem[] = [];
    const available: ClassItem[] = [];

    for (const c of classes) {
      if (
        q &&
        !c.code.toLowerCase().includes(q) &&
        !c.name.toLowerCase().includes(q) &&
        !c.lecturerName.toLowerCase().includes(q)
      ) {
        continue;
      }
      if (c.isEnrolled) {
        enrolled.push(c);
      } else {
        available.push(c);
      }
    }

    return { enrolledClasses: enrolled, availableClasses: available };
  }, [classes, deferredKeyword]);

  return (
    <Page className="bg-[#f8fafc] pb-24">
      <Header
        title="Lớp học phần"
        showBackIcon={false}
        className="zaui-header-white"
      />

      <Box
        className="space-y-5"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}
      >
        {/* Thanh tìm kiếm full-bleed gắn liền header */}
        <Box className="border-b border-slate-200 bg-white px-4 py-3">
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
            {/* Khu vực 1: Lớp đã đăng ký */}
            <Box>
              <Box className="mb-2 px-4">
                <Text.Title
                  size="small"
                  className="font-semibold tracking-[-0.01em] text-slate-900"
                >
                  Lớp của tôi ({enrolledClasses.length})
                </Text.Title>
              </Box>

              {enrolledClasses.length === 0 ? (
                <Box className="border-y border-slate-200 bg-white px-4 py-6 text-center">
                  <Text className="text-sm leading-relaxed text-slate-500">
                    Bạn chưa đăng ký lớp học phần nào. Chọn lớp bên dưới để điểm
                    danh và gửi đơn xin nghỉ phép.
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
                        <span className="truncate">GV. {cls.lecturerName}</span>
                        <span className="flex-shrink-0">
                          Phòng {cls.roomCode} ({cls.totalSessions} buổi)
                        </span>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>

            {/* Khu vực 2: Lớp mở đăng ký */}
            <Box>
              <Box className="mb-2 px-4">
                <Text.Title
                  size="small"
                  className="font-semibold tracking-[-0.01em] text-slate-900"
                >
                  Lớp đang mở đăng ký ({availableClasses.length})
                </Text.Title>
              </Box>

              {availableClasses.length === 0 ? (
                <Box className="border-y border-slate-200 bg-white px-4 py-6 text-center">
                  <Text className="text-sm text-slate-500">
                    {classes.length === 0
                      ? 'Hiện chưa có lớp học phần nào được mở.'
                      : 'Bạn đã đăng ký tất cả các lớp học phần hiện có.'}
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
                        <Text
                          translate="no"
                          className="text-[13px] font-semibold text-slate-500"
                        >
                          {cls.code}
                        </Text>
                        <Text className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                          {cls.name}
                        </Text>
                        <Text className="tabular-nums mt-0.5 truncate text-[13px] text-slate-500">
                          GV. {cls.lecturerName} — Phòng {cls.roomCode} (
                          {cls.totalSessions} buổi)
                        </Text>
                      </Box>
                      <Button
                        size="small"
                        loading={enrollingId === cls.id}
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
