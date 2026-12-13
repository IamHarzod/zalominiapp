import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  DatePicker,
  Header,
  Icon,
  Input,
  Page,
  Select,
  Text,
  useSnackbar,
} from 'zmp-ui';
import { useAtom } from 'jotai';
import { myClassesAtom } from '@/state/auth.state';
import apiService from '@/services/api.service';

const { Option } = Select;

export default function LeaveRequestPage() {
  const [classes, setClasses] = useAtom(myClassesAtom);
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [leaveDate, setLeaveDate] = useState<Date>(new Date());
  const [reasonText, setReasonText] = useState('');
  const [evidenceImage, setEvidenceImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState<any[]>([]);
  const [activeSegment, setActiveSegment] = useState<'create' | 'list'>('create');
  const [formErrors, setFormErrors] = useState<{
    classId?: string;
    reasonText?: string;
    evidenceImage?: string;
  }>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { openSnackbar } = useSnackbar();

  const fetchInitData = async () => {
    try {
      const [clsRes, reqRes] = await Promise.all([
        apiService.get('/attendance/my-classes'),
        apiService.get('/leave-requests'),
      ]);
      const clsList = clsRes.data.data || [];
      setClasses(clsList);
      if (clsList.length > 0 && !classId) {
        setClassId(clsList[0].id);
      }
      setRequests(reqRes.data.data || []);
    } catch {
      // Ignore if offline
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
      openSnackbar({
        text: 'Vui lòng điền đầy đủ thông tin còn thiếu.',
        type: 'warning',
      });
      return;
    }

    setFormErrors({});

    setSubmitting(true);
    try {
      const formattedDate = leaveDate.toISOString().split('T')[0];
      await apiService.post('/leave-requests', {
        classId,
        leave_date: formattedDate,
        reason_text: reasonText.trim(),
        imageBase64: evidenceImage.startsWith('data:') ? evidenceImage : '',
      });

      setReasonText('');
      setEvidenceImage(null);
      await fetchInitData();
      setActiveSegment('list');
      openSnackbar({
        text: 'Đã gửi đơn! Gemini AI đã thẩm định xong minh chứng.',
        type: 'success',
        duration: 4000,
      });
    } catch (error: any) {
      openSnackbar({
        text: error?.response?.data?.message || 'Lỗi gửi đơn xin nghỉ.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getLeaveStatusLabel = (status: string) => {
    if (status === 'APPROVED') return 'Đã duyệt';
    if (status === 'REJECTED') return 'Từ chối';
    return 'Chờ duyệt';
  };

  return (
    <Page className="bg-[#f8fafc] pb-24">
      <Header
        title="Đơn xin nghỉ phép"
        showBackIcon={false}
        className="zaui-header-white"
      />

      <Box
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 52px)' }}
      >
        {/* Thanh chuyển chế độ Tạo đơn / Đơn đã gửi với pill trượt mượt */}
        <Box className="border-b border-slate-200 bg-white px-4 py-3">
          <Box
            role="tablist"
            aria-label="Chế độ đơn xin nghỉ phép"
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
              type="button"
              role="tab"
              aria-selected={activeSegment === 'create'}
              onClick={() => setActiveSegment('create')}
              className={`relative z-10 rounded-lg py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${activeSegment === 'create'
                ? 'text-[#0068ff]'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Tạo đơn mới
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSegment === 'list'}
              onClick={() => setActiveSegment('list')}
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
              role="tabpanel"
              className="zattend-tab-enter mt-4 space-y-4 border-y border-slate-200 bg-white p-4"
            >
              <Box>
                <Select
                  label="Môn học xin nghỉ"
                  value={classId}
                  onChange={(val) => {
                    setClassId(String(val));
                    setFormErrors((prev) => ({ ...prev, classId: undefined }));
                  }}
                >
                  {classes.map((c) => (
                    <Option
                      key={c.id}
                      value={c.id}
                      title={`${c.code} - ${c.name}`}
                    />
                  ))}
                </Select>
                {formErrors.classId && (
                  <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                    {formErrors.classId}
                  </Text>
                )}
              </Box>

              <DatePicker
                label="Ngày xin nghỉ"
                value={leaveDate}
                onChange={(date) => setLeaveDate(date)}
                mask
                maskClosable
                dateFormat="dd/mm/yyyy"
              />

              <Box>
                <Input.TextArea
                  label="Lý do chi tiết"
                  name="reasonText"
                  placeholder="Ví dụ: Em bị sốt siêu vi, có giấy khám bệnh của bệnh viện…"
                  value={reasonText}
                  onChange={(e) => {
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
              </Box>

              <Box>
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
              </Box>

              <Button
                fullWidth
                size="large"
                loading={submitting}
                onClick={handleSubmit}
                className="zattend-pressable h-12 rounded-xl bg-[#0068ff] text-sm font-semibold text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
              >
                Gửi đơn xin nghỉ
              </Button>
            </Box>
        ) : (
                  <Box
                    key="segment-list"
                    role="tabpanel"
                    className="zattend-tab-enter mt-4"
                  >
                    {requests.length === 0 ? (
                      <Box className="border-y border-slate-200 bg-white px-4 py-10 text-center">
                        <Text className="text-sm text-slate-500">
                          Bạn chưa gửi đơn xin nghỉ phép nào.
                        </Text>
                        <Button
                          size="small"
                          onClick={() => setActiveSegment('create')}
                          className="zattend-pressable mt-3 rounded-lg bg-[#0068ff] font-medium text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
                        >
                          Tạo đơn đầu tiên
                        </Button>
                      </Box>
                    ) : (
                      <Box className="divide-y divide-slate-100 border-y border-slate-200 bg-white">
                        {requests.map((req) => (
                          <Box key={req.id} className="px-4 py-3.5">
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
                                  Ngày nghỉ: {req.targetDate || req.leaveDate}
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

