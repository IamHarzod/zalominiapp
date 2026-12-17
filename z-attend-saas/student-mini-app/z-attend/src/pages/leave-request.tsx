import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  DatePicker,
  Header,
  Icon,
  Input,
  Page,
  Text,
  useSnackbar,
} from 'zmp-ui';
import { useAtom, useAtomValue } from 'jotai';
import { myClassesAtom, userAtom } from '@/state/auth.state';
import apiService from '@/services/api.service';
import {
  clearLeaveDraft,
  loadLeaveDraft,
  saveLeaveDraft,
} from '@/services/leave-draft.service';
import { SearchableSelectSheet } from '@/components/searchable-select-sheet';

const leaveDateFormatter = new Intl.DateTimeFormat('vi-VN');
const draftTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
});

function formatLeaveDateDisplay(value?: string | null): string {
  if (!value) return 'Chưa rõ ngày';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return leaveDateFormatter.format(parsed);
}

function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalIsoDate(iso?: string | null): Date {
  if (!iso) return new Date();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return new Date();
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function getInitialSegment(): 'create' | 'list' {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('tab') === 'list' ? 'list' : 'create';
  } catch {
    return 'create';
  }
}

export default function LeaveRequestPage() {
  const user = useAtomValue(userAtom);
  const userId = user?.id ?? null;
  const [classes, setClasses] = useAtom(myClassesAtom);

  const initialDraft = useMemo(() => loadLeaveDraft(userId), [userId]);

  const [classId, setClassId] = useState(
    () => initialDraft?.classId || classes[0]?.id || '',
  );
  const [leaveDate, setLeaveDate] = useState<Date>(() =>
    initialDraft?.leaveDate ? parseLocalIsoDate(initialDraft.leaveDate) : new Date(),
  );
  const [reasonText, setReasonText] = useState(
    () => initialDraft?.reasonText || '',
  );
  const [restoredDraftAt, setRestoredDraftAt] = useState<number | null>(
    () => initialDraft?.savedAt ?? null,
  );
  const [evidenceImage, setEvidenceImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [requests, setRequests] = useState<any[]>([]);
  const [activeSegment, setActiveSegment] = useState<'create' | 'list'>(
    getInitialSegment,
  );
  const [formErrors, setFormErrors] = useState<{
    classId?: string;
    reasonText?: string;
    evidenceImage?: string;
  }>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const classBoxRef = useRef<HTMLDivElement | null>(null);
  const reasonBoxRef = useRef<HTMLDivElement | null>(null);
  const evidenceBoxRef = useRef<HTMLDivElement | null>(null);
  const createTabRef = useRef<HTMLButtonElement | null>(null);
  const listTabRef = useRef<HTMLButtonElement | null>(null);
  const hasUserEditedRef = useRef(false);
  const latestFormRef = useRef({ classId, leaveDate, reasonText });
  latestFormRef.current = { classId, leaveDate, reasonText };

  const { openSnackbar } = useSnackbar();

  // Auto-save bản nháp (debounce 300ms) và flush ngay khi unmount/chuyển tab
  useEffect(() => {
    if (!userId || !hasUserEditedRef.current) return;
    const todayIso = formatLocalIsoDate(new Date());
    const dateIso = formatLocalIsoDate(leaveDate);
    const hasMeaningfulContent =
      reasonText.trim().length > 0 || dateIso !== todayIso;

    const timer = window.setTimeout(() => {
      if (hasMeaningfulContent) {
        saveLeaveDraft(userId, { classId, leaveDate: dateIso, reasonText });
      } else {
        clearLeaveDraft(userId);
        setRestoredDraftAt(null);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [userId, classId, leaveDate, reasonText]);

  useEffect(() => {
    return () => {
      if (!userId || !hasUserEditedRef.current) return;
      const {
        classId: latestClassId,
        leaveDate: latestDate,
        reasonText: latestReason,
      } = latestFormRef.current;
      const todayIso = formatLocalIsoDate(new Date());
      const dateIso = formatLocalIsoDate(latestDate);
      if (latestReason.trim().length > 0 || dateIso !== todayIso) {
        saveLeaveDraft(userId, {
          classId: latestClassId,
          leaveDate: dateIso,
          reasonText: latestReason,
        });
      } else {
        clearLeaveDraft(userId);
      }
    };
  }, [userId]);

  const handleClearDraft = () => {
    hasUserEditedRef.current = false;
    clearLeaveDraft(userId);
    setRestoredDraftAt(null);
    setClassId(classes[0]?.id || '');
    setLeaveDate(new Date());
    setReasonText('');
    setEvidenceImage(null);
    setFormErrors({});
    openSnackbar({
      text: 'Đã xóa bản nháp.',
      type: 'info',
      duration: 2500,
    });
  };

  const handleSegmentChange = (next: 'create' | 'list') => {
    setActiveSegment(next);
    try {
      const url = new URL(window.location.href);
      if (next === 'create') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', next);
      }
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore in restricted WebView
    }
  };

  const hasUnsavedDraft = Boolean(reasonText.trim() || evidenceImage);

  useEffect(() => {
    if (!hasUnsavedDraft) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedDraft]);

  const fetchInitData = async () => {
    setLoadingList(true);
    try {
      const [clsRes, reqRes] = await Promise.all([
        apiService.get('/attendance/my-classes'),
        apiService.get('/leave-requests'),
      ]);
      const clsList = clsRes.data.data || [];
      setClasses(clsList);
      if (clsList.length > 0) {
        setClassId((prev) =>
          prev && clsList.some((c: any) => c.id === prev) ? prev : clsList[0].id,
        );
      }
      setRequests(reqRes.data.data || []);
    } catch {
      // Ignore if offline
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchInitData();
  }, []);

  // Nén ảnh thành Base64 JPEG (tối đa 1024px) để gửi thẳng lên Backend & Gemini Vision
  const compressImageToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không thể đọc file ảnh'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result || ''));
        img.onload = () => {
          const maxDim = 1024;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result || ''));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  };

  const handleChooseImage = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await compressImageToBase64(file);
      setEvidenceImage(base64);
      setFormErrors((prev) => ({ ...prev, evidenceImage: undefined }));
    } catch {
      openSnackbar({
        text: 'Không thể đọc ảnh đã chọn. Vui lòng thử ảnh khác.',
        type: 'error',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    const nextErrors: {
      classId?: string;
      reasonText?: string;
      evidenceImage?: string;
    } = {};
    if (!classId) nextErrors.classId = 'Vui lòng chọn môn học xin nghỉ.';
    if (!reasonText.trim())
      nextErrors.reasonText = 'Vui lòng nhập lý do xin nghỉ.';
    if (!evidenceImage)
      nextErrors.evidenceImage = 'Vui lòng đính kèm ảnh minh chứng.';

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      const firstErrorContainer = nextErrors.classId
        ? classBoxRef.current
        : nextErrors.reasonText
          ? reasonBoxRef.current
          : evidenceBoxRef.current;
      firstErrorContainer
        ?.querySelector<HTMLElement>('button, textarea, input')
        ?.focus();
      openSnackbar({
        text: 'Vui lòng điền đầy đủ thông tin còn thiếu.',
        type: 'warning',
      });
      return;
    }

    setFormErrors({});

    setSubmitting(true);
    try {
      const formattedDate = formatLocalIsoDate(leaveDate);
      await apiService.post('/leave-requests', {
        classId,
        leave_date: formattedDate,
        reason_text: reasonText.trim(),
        imageBase64: evidenceImage.startsWith('data:') ? evidenceImage : '',
      });

      hasUserEditedRef.current = false;
      clearLeaveDraft(userId);
      setRestoredDraftAt(null);
      setReasonText('');
      setLeaveDate(new Date());
      setEvidenceImage(null);
      await fetchInitData();
      handleSegmentChange('list');
      openSnackbar({
        text: 'Đã gửi đơn! Gemini AI đã thẩm định xong minh chứng.',
        type: 'success',
        duration: 4000,
      });
    } catch (error: any) {
      openSnackbar({
        text:
          error?.response?.data?.message ||
          'Không thể gửi đơn xin nghỉ. Vui lòng kiểm tra kết nối mạng và thử lại.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const classOptions = useMemo(
    () =>
      classes.map((c) => ({
        value: c.id,
        label: c.name,
        subLabel: c.code,
      })),
    [classes],
  );

  const getLeaveStatusLabel = (status: string) => {
    if (status === 'APPROVED') return 'Đã duyệt';
    if (status === 'REJECTED') return 'Từ chối';
    return 'Chờ duyệt';
  };

  return (
    <Page className="bg-[#f8fafc] pb-28">
      <Header
        title="Đơn xin nghỉ phép"
        showBackIcon={false}
        className="zaui-header-white"
      />

      <Box
        style={{
          paddingTop:
            'calc(var(--zaui-safe-area-inset-top, env(safe-area-inset-top, 0px)) + 56px)',
        }}
      >
        {/* Thanh chuyển chế độ Tạo đơn / Đơn đã gửi với pill trượt mượt */}
        <Box className="border-b border-slate-200 bg-white px-4 py-3">
          <Box
            role="tablist"
            aria-label="Chế độ đơn xin nghỉ phép"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                const next = activeSegment === 'create' ? 'list' : 'create';
                handleSegmentChange(next);
                (next === 'create' ? createTabRef : listTabRef).current?.focus();
              }
            }}
            className="relative grid grid-cols-2 rounded-xl bg-slate-100 p-1"
          >
            <span
              aria-hidden="true"
              className="zattend-segment-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm"
              style={{
                transform:
                  activeSegment === 'list'
                    ? 'translate3d(100%, 0, 0)'
                    : 'translate3d(0, 0, 0)',
              }}
            />
            <button
              ref={createTabRef}
              id="leave-tab-create"
              type="button"
              role="tab"
              aria-selected={activeSegment === 'create'}
              aria-controls="leave-panel-create"
              tabIndex={activeSegment === 'create' ? 0 : -1}
              onClick={() => handleSegmentChange('create')}
              className={`relative z-10 rounded-lg py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${activeSegment === 'create'
                ? 'text-[#0068ff]'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Tạo đơn mới
            </button>
            <button
              ref={listTabRef}
              id="leave-tab-list"
              type="button"
              role="tab"
              aria-selected={activeSegment === 'list'}
              aria-controls="leave-panel-list"
              tabIndex={activeSegment === 'list' ? 0 : -1}
              onClick={() => handleSegmentChange('list')}
              className={`tabular-nums relative z-10 rounded-lg py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${activeSegment === 'list'
                ? 'text-[#0068ff]'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Đơn đã gửi ({requests.length})
            </button>
          </Box>
        </Box>

        {activeSegment === 'create' ? (
          <Box
            key="segment-create"
            id="leave-panel-create"
            role="tabpanel"
            aria-labelledby="leave-tab-create"
            className="zattend-tab-enter mt-4 space-y-4 border-y border-slate-200 bg-white p-4"
          >
            {restoredDraftAt !== null && (
              <Box
                role="status"
                aria-live="polite"
                className="flex items-center justify-between gap-2 rounded-xl border border-[#0068ff]/20 bg-[#0068ff]/[0.06] px-3.5 py-2.5"
              >
                <Box className="flex min-w-0 items-center gap-2">
                  <Icon
                    icon="zi-note"
                    size={16}
                    aria-hidden="true"
                    className="flex-shrink-0 text-[#0068ff]"
                  />
                  <Text className="truncate text-[13px] font-medium text-slate-800">
                    Đã khôi phục bản nháp (lưu lúc{' '}
                    <span className="tabular-nums">
                      {draftTimeFormatter.format(new Date(restoredDraftAt))}
                    </span>
                    )
                  </Text>
                </Box>
                <button
                  type="button"
                  onClick={handleClearDraft}
                  className="flex-shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 active:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  Xóa nháp
                </button>
              </Box>
            )}

            <div ref={classBoxRef}>
                <SearchableSelectSheet
                label="Môn học xin nghỉ"
                placeholder="Chọn môn học…"
                value={classId}
                options={classOptions}
                onChange={(val) => {
                  hasUserEditedRef.current = true;
                  setClassId(val);
                  setFormErrors((prev) => ({ ...prev, classId: undefined }));
                }}
              />
              {formErrors.classId && (
                <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                  {formErrors.classId}
                </Text>
              )}
            </div>

            <DatePicker
              label="Ngày xin nghỉ"
              value={leaveDate}
              onChange={(date) => {
                hasUserEditedRef.current = true;
                setLeaveDate(date);
              }}
              mask
              maskClosable
              dateFormat="dd/mm/yyyy"
            />

            <div ref={reasonBoxRef}>
              <Input.TextArea
                label="Lý do chi tiết"
                name="reasonText"
                autoComplete="off"
                aria-invalid={Boolean(formErrors.reasonText)}
                placeholder="Ví dụ: Em bị sốt siêu vi, có giấy khám bệnh của bệnh viện…"
                value={reasonText}
                onChange={(e) => {
                  hasUserEditedRef.current = true;
                  setReasonText(e.target.value);
                  if (e.target.value.trim()) {
                    setFormErrors((prev) => ({
                      ...prev,
                      reasonText: undefined,
                    }));
                  }
                }}
                maxLength={300}
                showCount
              />
              {formErrors.reasonText && (
                <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                  {formErrors.reasonText}
                </Text>
              )}
            </div>

            <div ref={evidenceBoxRef}>
              <label
                htmlFor="leave-evidence-upload"
                className="mb-2 block text-[13px] font-medium text-slate-700"
              >
                Ảnh giấy khám bệnh / minh chứng
              </label>

              <input
                id="leave-evidence-upload"
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Tải lên ảnh giấy khám bệnh hoặc minh chứng"
                onChange={handleFileChange}
                className="hidden"
              />

              {evidenceImage ? (
                <Box className="zattend-scale-in relative overflow-hidden rounded-xl border border-slate-200">
                  <img
                    src={evidenceImage}
                    alt="Ảnh minh chứng xin nghỉ phép"
                    width={640}
                    height={192}
                    className="h-48 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setEvidenceImage(null)}
                    aria-label="Xóa ảnh minh chứng"
                    className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white transition-opacity hover:bg-slate-900 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Icon icon="zi-close" size={16} aria-hidden="true" />
                  </button>
                </Box>
              ) : (
                <button
                  type="button"
                  onClick={handleChooseImage}
                  className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#0068ff]/50 bg-[#0068ff]/[0.04] px-4 py-7 text-center transition-colors hover:bg-[#0068ff]/[0.08] active:bg-[#0068ff]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]"
                >
                  <Icon
                    icon="zi-camera"
                    size={28}
                    aria-hidden="true"
                    className="text-[#0068ff]"
                  />
                  <Text className="mt-2 text-sm font-semibold text-[#0068ff]">
                    Chụp ảnh hoặc chọn từ thư viện
                  </Text>
                  <Text className="mt-0.5 text-[13px] text-slate-500">
                    AI đối chiếu thông tin trên giấy để giảng viên duyệt nhanh
                  </Text>
                </button>
              )}
              {formErrors.evidenceImage && (
                <Text role="alert" className="mt-1.5 text-[13px] text-rose-600">
                  {formErrors.evidenceImage}
                </Text>
              )}
            </div>

            <Button
              fullWidth
              size="large"
              loading={submitting}
              onClick={handleSubmit}
              className="zattend-pressable h-12 rounded-xl bg-[#0068ff] text-sm font-semibold text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
            >
              {submitting ? 'Đang gửi đơn…' : 'Gửi đơn xin nghỉ'}
            </Button>
          </Box>
        ) : (
          <Box
            key="segment-list"
            id="leave-panel-list"
            role="tabpanel"
            aria-labelledby="leave-tab-list"
            className="zattend-tab-enter mt-4"
          >
            {loadingList ? (
              <Box
                aria-live="polite"
                className="border-y border-slate-200 bg-white px-4 py-10 text-center"
              >
                <Text className="text-sm text-slate-500">
                  Đang tải danh sách đơn xin nghỉ…
                </Text>
              </Box>
            ) : requests.length === 0 ? (
              <Box className="border-y border-slate-200 bg-white px-4 py-10 text-center">
                <Text className="text-sm text-slate-500">
                  Bạn chưa gửi đơn xin nghỉ phép nào.
                </Text>
                <Button
                  size="small"
                  onClick={() => handleSegmentChange('create')}
                  className="zattend-pressable mt-3 rounded-lg bg-[#0068ff] font-medium text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
                >
                  Tạo đơn đầu tiên
                </Button>
              </Box>
            ) : (
              <Box className="divide-y divide-slate-100 border-y border-slate-200 bg-white">
                {requests.map((req) => (
                  <Box
                    key={req.id}
                    className="px-4 py-3.5"
                    style={{
                      contentVisibility: 'auto',
                      containIntrinsicSize: '0 92px',
                    }}
                  >
                    <Box className="flex items-start justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${req.status === 'APPROVED'
                          ? 'bg-emerald-600'
                          : req.status === 'REJECTED'
                            ? 'bg-rose-600'
                            : 'bg-amber-500'
                          }`}
                      />
                      <Box className="min-w-0 flex-1">
                        <Text className="break-words text-sm font-semibold text-slate-900">
                          {req.classroom?.name ||
                            req.classEntity?.name ||
                            'Môn học'}
                        </Text>
                        <Text className="tabular-nums mt-0.5 text-[13px] text-slate-500">
                          Ngày nghỉ:{' '}
                          {formatLeaveDateDisplay(
                            req.targetDate || req.leaveDate,
                          )}
                        </Text>
                        <Text className="mt-1.5 break-words text-[13px] leading-relaxed text-slate-600">
                          {req.reason || req.reasonText}
                        </Text>
                      </Box>
                      <span
                        className={`flex-shrink-0 rounded-md px-2.5 py-0.5 text-[13px] font-semibold ${req.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : req.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                          }`}
                      >
                        {getLeaveStatusLabel(req.status)}
                      </span>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Page >
  );
}

