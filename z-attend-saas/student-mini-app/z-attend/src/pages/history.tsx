import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Header, Icon, Page, Text } from 'zmp-ui';
import { useAtom } from 'jotai';
import { myClassesAtom } from '@/state/auth.state';
import apiService from '@/services/api.service';
import { SearchableSelectSheet } from '@/components/searchable-select-sheet';

const dateFormatter = new Intl.DateTimeFormat('vi-VN');
const numberFormatter = new Intl.NumberFormat('vi-VN');

function formatDateSafe(value?: string | null): string {
  if (!value) return 'Chưa có thời gian';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Chưa có thời gian';
  return dateFormatter.format(date);
}

function getInitialClassFilter(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('classId') || 'ALL';
  } catch {
    return 'ALL';
  }
}

export default function HistoryPage() {
  const [selectedClass, setSelectedClass] = useState(getInitialClassFilter);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [classes, setClasses] = useAtom(myClassesAtom);

  const handleSelectClass = (nextClassId: string) => {
    setSelectedClass(nextClassId);
    try {
      const url = new URL(window.location.href);
      if (nextClassId === 'ALL') {
        url.searchParams.delete('classId');
      } else {
        url.searchParams.set('classId', nextClassId);
      }
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore in restricted WebView environments
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [histRes, clsRes] = await Promise.all([
        apiService.get('/attendance/my-history'),
        apiService.get('/attendance/my-classes'),
      ]);
      setRecords(histRes.data.data || []);
      setClasses(clsRes.data.data || []);
    } catch {
      setLoadError(
        'Không thể tải lịch sử chuyên cần. Vui lòng kiểm tra kết nối mạng và thử lại.',
      );
    } finally {
      setLoading(false);
    }
  }, [setClasses]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const {
    filteredRecords,
    presentCount,
    lateCount,
    absentCount,
    progressPercent,
    presentPct,
    latePct,
    absentPct,
  } = useMemo(() => {
    const filtered: any[] = [];
    let present = 0;
    let late = 0;
    let absent = 0;

    for (const r of records) {
      if (selectedClass !== 'ALL' && r.session?.classId !== selectedClass) {
        continue;
      }
      filtered.push(r);
      if (r.status === 'PRESENT') present++;
      else if (r.status === 'LATE') late++;
      else if (r.status === 'ABSENT') absent++;
    }

    const total = filtered.length;
    return {
      filteredRecords: filtered,
      presentCount: present,
      lateCount: late,
      absentCount: absent,
      progressPercent:
        total > 0 ? Math.round(((present + late) / total) * 100) : 100,
      presentPct: total > 0 ? (present / total) * 100 : 100,
      latePct: total > 0 ? (late / total) * 100 : 0,
      absentPct: total > 0 ? (absent / total) * 100 : 0,
    };
  }, [records, selectedClass]);

  const activeClassRisk = useMemo(
    () => classes.find((c) => c.id === selectedClass)?.aiRiskLevel || 'SAFE',
    [classes, selectedClass],
  );

  const classFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả môn học' },
      ...classes.map((c) => ({
        value: c.id,
        label: c.name,
        subLabel: c.code,
      })),
    ],
    [classes],
  );

  const getRiskBadge = (level: string) => {
    if (level === 'CRITICAL') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 text-[13px] font-semibold text-rose-700">
          <Icon icon="zi-warning-solid" size={14} aria-hidden="true" />
          Nguy cơ cấm thi
        </span>
      );
    }
    if (level === 'WARNING') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-[13px] font-semibold text-amber-700">
          <Icon icon="zi-warning" size={14} aria-hidden="true" />
          Cần lưu ý
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-[13px] font-semibold text-emerald-700">
        <Icon icon="zi-check-circle-solid" size={14} aria-hidden="true" />
        Chuyên cần tốt
      </span>
    );
  };

  const getStatusLabel = (status: string) => {
    if (status === 'PRESENT') return 'Có mặt';
    if (status === 'LATE') return 'Đi muộn';
    if (status === 'EXCUSED') return 'Có phép';
    return 'Vắng';
  };

  return (
    <Page className="bg-[#f8fafc] pb-28">
      <Header
        title="Lịch sử chuyên cần"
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
        {/* Bảng tổng quan chuyên cần full-bleed với thanh tiến độ đa đoạn */}
        <Box className="border-b border-slate-200 bg-white px-4 py-5">
          <Box className="flex items-end justify-between gap-2">
            <Box>
              <Text className="text-[13px] text-slate-500">
                Tỷ lệ tham gia
              </Text>
              <Text className="tabular-nums text-3xl font-bold tracking-[-0.03em] text-slate-900">
                {progressPercent}%
              </Text>
            </Box>
            {getRiskBadge(activeClassRisk)}
          </Box>

          {/* Thanh tỷ lệ 3 đoạn (Có mặt / Đi muộn / Vắng) */}
          <Box
            role="progressbar"
            aria-label="Tỷ lệ tham gia"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <Box
              className="h-full bg-emerald-600"
              style={{ width: `${presentPct}%` }}
            />
            <Box
              className="h-full bg-amber-500"
              style={{ width: `${latePct}%` }}
            />
            <Box
              className="h-full bg-rose-600"
              style={{ width: `${absentPct}%` }}
            />
          </Box>

          <Box className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-3.5 text-center">
            <Box>
              <Text className="tabular-nums text-lg font-bold text-emerald-700">
                {presentCount}
              </Text>
              <Text className="text-[13px] text-slate-500">Có mặt</Text>
            </Box>
            <Box>
              <Text className="tabular-nums text-lg font-bold text-amber-600">
                {lateCount}
              </Text>
              <Text className="text-[13px] text-slate-500">Đi muộn</Text>
            </Box>
            <Box>
              <Text className="tabular-nums text-lg font-bold text-rose-600">
                {absentCount}
              </Text>
              <Text className="text-[13px] text-slate-500">Vắng</Text>
            </Box>
          </Box>
        </Box>

        {/* Bộ lọc môn học */}
        <Box className="border-y border-slate-200 bg-white px-4 py-3">
            <SearchableSelectSheet
            label="Lọc theo môn học"
            placeholder="Chọn môn học…"
            value={selectedClass}
            options={classFilterOptions}
            onChange={(val) => handleSelectClass(val)}
          />
        </Box>

        {/* Danh sách các buổi điểm danh */}
        <Box>
          <Box className="mb-2 px-4">
            <Text.Title
              size="small"
              className="tabular-nums font-semibold tracking-[-0.01em] text-slate-900"
            >
              Nhật ký điểm danh ({filteredRecords.length})
            </Text.Title>
          </Box>

          {loading ? (
            <Box
              aria-live="polite"
              className="border-y border-slate-200 bg-white px-4 py-8 text-center"
            >
              <Text className="text-sm text-slate-500">
                Đang tải lịch sử chuyên cần…
              </Text>
            </Box>
          ) : loadError ? (
            <Box
              role="alert"
              className="border-y border-slate-200 bg-white px-4 py-8 text-center"
            >
              <Text className="text-sm text-rose-600">{loadError}</Text>
              <Button
                size="small"
                onClick={fetchData}
                className="zattend-pressable mt-3 rounded-lg bg-[#0068ff] font-medium text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
              >
                Thử lại
              </Button>
            </Box>
          ) : filteredRecords.length === 0 ? (
            <Box className="border-y border-slate-200 bg-white px-4 py-8 text-center">
              <Text className="text-sm text-slate-500">
                Chưa có bản ghi điểm danh nào cho lựa chọn này.
              </Text>
            </Box>
          ) : (
            <Box
              key={selectedClass}
              className="zattend-tab-enter divide-y divide-slate-100 border-y border-slate-200 bg-white"
            >
              {filteredRecords.map((item) => (
                <Box
                  key={item.id}
                  className="px-4 py-3.5"
                  style={{
                    contentVisibility: 'auto',
                    containIntrinsicSize: '0 76px',
                  }}
                >
                  <Box className="flex items-start justify-between gap-2">
                    <Box className="flex min-w-0 flex-1 items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${item.status === 'PRESENT'
                          ? 'bg-emerald-600'
                          : item.status === 'LATE'
                            ? 'bg-amber-500'
                            : item.status === 'EXCUSED'
                              ? 'bg-slate-400'
                              : 'bg-rose-600'
                          }`}
                      />
                      <Box className="min-w-0 flex-1">
                        <Text className="break-words text-sm font-semibold text-slate-900">
                          {item.session?.classroom?.name ||
                            item.session?.classEntity?.name ||
                            'Môn học'}
                        </Text>
                        <Box className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-slate-500">
                          <span>Buổi {item.session?.sessionNumber ?? '—'}</span>
                          <span>{formatDateSafe(item.checkinTime)}</span>
                          {typeof item.distanceMeters === 'number' && (
                            <span className="inline-flex items-center gap-1">
                              <Icon
                                icon="zi-location"
                                size={12}
                                aria-hidden="true"
                                className="text-slate-400"
                              />
                              {numberFormatter.format(item.distanceMeters)}&nbsp;m
                            </span>
                          )}
                        </Box>
                      </Box>
                    </Box>
                    <span
                      className={`flex-shrink-0 rounded-md px-2.5 py-0.5 text-[13px] font-semibold ${item.status === 'PRESENT'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.status === 'LATE'
                          ? 'bg-amber-50 text-amber-700'
                          : item.status === 'EXCUSED'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                    >
                      {getStatusLabel(item.status)}
                    </span>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Box>
    </Page>
  );
}
