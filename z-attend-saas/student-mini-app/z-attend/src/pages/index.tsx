import React, { useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Header,
  Icon,
  Input,
  Modal,
  Page,
  Text,
  useSnackbar,
} from 'zmp-ui';
import { useAtomValue, useSetAtom } from 'jotai';
import {
  activeTabAtom,
  myClassesAtom,
  userAtom,
} from '@/state/auth.state';
import apiService from '@/services/api.service';
import {
  AttendanceQrError,
  getZaloLocationTokenSafe,
  parseAttendanceQrContent,
  scanAttendanceQR,
} from '@/services/zalo.service';

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export default function HomePage() {
  const user = useAtomValue(userAtom);
  const myClasses = useAtomValue(myClassesAtom);
  const setActiveTab = useSetAtom(activeTabAtom);

  const [scanStage, setScanStage] = useState<'idle' | 'gps' | 'submitting'>('idle');
  const isScanning = scanStage !== 'idle';

  // Modal giải thích quyền Vị trí & Camera đúng chuẩn chính sách Zalo
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [hasAcceptedPermissionInfo, setHasAcceptedPermissionInfo] = useState(
    () => localStorage.getItem('zattend_perm_explained') === 'true',
  );

  // Modal nhập giả lập QR khi test trên trình duyệt Desktop
  const [showManualQrModal, setShowManualQrModal] = useState(false);
  const [manualSessionId, setManualSessionId] = useState('');
  const [manualQrToken, setManualQrToken] = useState('');
  const [manualQrErrors, setManualQrErrors] = useState<{
    sessionId?: string;
    qrToken?: string;
  }>({});
  const manualSessionBoxRef = useRef<HTMLDivElement | null>(null);
  const manualTokenBoxRef = useRef<HTMLDivElement | null>(null);

  const [lastCheckin, setLastCheckin] = useState<{
    message: string;
    distanceMeters: number;
    status: string;
    time: string;
    isSuccess: boolean;
  } | null>(null);

  const { openSnackbar } = useSnackbar();

  if (!user) return null;

  // Quét mã QR lớp học để điểm danh
  const submitCheckIn = async (sessionId: string, qrToken: string) => {
    // Kiểm tra định dạng QR trước khi bật GPS hay gọi API
    let validated: { sessionId: string; qrToken: string };
    try {
      validated = parseAttendanceQrContent(`${sessionId}|${qrToken}`);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Mã QR không phải mã điểm danh Z-Attend. Vui lòng quét mã QR trên màn chiếu của giảng viên.';
      setLastCheckin({
        isSuccess: false,
        message: msg,
        distanceMeters: 0,
        status: 'INVALID_QR',
        time: timeFormatter.format(new Date()),
      });
      openSnackbar({ text: msg, type: 'error', duration: 4000 });
      return;
    }

    setScanStage('gps');
    try {
      const loc = await getZaloLocationTokenSafe();
      setScanStage('submitting');
      const response = await apiService.post('/attendance/check-in', {
        sessionId: validated.sessionId,
        qrToken: validated.qrToken,
        clientLat: loc.lat,
        clientLong: loc.long,
      });

      const resData = response.data.data;
      const dist = resData.record?.distanceMeters ?? 0;
      const st = resData.record?.status ?? 'PRESENT';
      setLastCheckin({
        isSuccess: true,
        message: resData.message,
        distanceMeters: dist,
        status: st,
        time: timeFormatter.format(new Date()),
      });
      openSnackbar({
        text: `Điểm danh ${st === 'LATE' ? 'đi muộn' : 'thành công'}! Cách phòng ${dist}m`,
        type: 'success',
        duration: 4000,
      });
    } catch (error: any) {
      const errData = error?.response?.data;
      const errMsg =
        errData?.message ||
        error?.message ||
        'Điểm danh thất bại. Vui lòng kiểm tra mã QR hoặc vị trí GPS!';
      setLastCheckin({
        isSuccess: false,
        message: errMsg,
        distanceMeters: 0,
        status: 'ERROR',
        time: timeFormatter.format(new Date()),
      });
      openSnackbar({
        text: errMsg,
        type: 'error',
        duration: 4500,
      });
    } finally {
      setScanStage('idle');
    }
  };

  const executeScan = async () => {
    if (isScanning) return;
    try {
      const scanned = await scanAttendanceQR();
      if (!scanned) return;
      await submitCheckIn(scanned.sessionId, scanned.qrToken);
    } catch (err: any) {
      if (
        err?.code === 'DESKTOP_BROWSER_MODE' ||
        err?.message === 'DESKTOP_BROWSER_MODE'
      ) {
        setShowManualQrModal(true);
        return;
      }

      if (err instanceof AttendanceQrError && err.code === 'INVALID_QR') {
        setLastCheckin({
          isSuccess: false,
          message: err.message,
          distanceMeters: 0,
          status: 'INVALID_QR',
          time: timeFormatter.format(new Date()),
        });
        openSnackbar({
          text: 'Mã QR không phải mã điểm danh Z-Attend.',
          type: 'error',
          duration: 4000,
        });
        return;
      }

      const msg =
        err?.message ||
        'Không thể mở Camera quét mã QR. Vui lòng cấp quyền Camera cho Zalo.';
      setLastCheckin({
        isSuccess: false,
        message: msg,
        distanceMeters: 0,
        status: 'CAMERA_ERROR',
        time: timeFormatter.format(new Date()),
      });
      openSnackbar({
        text: msg,
        type: 'error',
        duration: 4000,
      });
    }
  };

  const handleScanButtonClick = () => {
    if (!hasAcceptedPermissionInfo) {
      setShowPermissionModal(true);
      return;
    }
    executeScan();
  };

  return (
    <Page className="bg-[#f8fafc] pb-28">
      <Header
        title="Z-Attend"
        showBackIcon={false}
        className="zaui-header-marine"
      />

      {/* Dải nhận diện Sinh viên trên nền Marine lưới QR */}
      <Box
        className="zattend-marine-stage px-4 pb-10 text-white"
        style={{
          paddingTop:
            'calc(var(--zaui-safe-area-inset-top, env(safe-area-inset-top, 0px)) + 64px)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="zattend-pressable flex w-full items-center gap-3.5 rounded-xl text-left transition-opacity hover:opacity-95 active:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0068ff]"
          aria-label="Mở thông tin cá nhân"
        >
          <Box className="relative flex-shrink-0">
            <Avatar
              src={user.avatarUrl}
              size={50}
              className="border-2 border-white/80 bg-[#0052cc] font-semibold text-white"
            >
              {user.fullName?.charAt(0) || 'SV'}
            </Avatar>
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0068ff] bg-white text-[#0068ff]"
            >
              <Icon icon="zi-edit" size={10} />
            </span>
          </Box>
          <Box className="min-w-0 flex-1">
            <Text.Title
              size="normal"
              className="truncate font-semibold tracking-[-0.01em] text-white"
            >
              {user.fullName}
            </Text.Title>
            <Box className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-white/85">
              <span
                translate="no"
                className="tabular-nums font-medium text-white"
              >
                {user.studentCode}
              </span>
              {user.administrativeClass && (
                <span>
                  Lớp <span translate="no">{user.administrativeClass}</span>
                </span>
              )}
              {user.cohort && <span translate="no">{user.cohort}</span>}
            </Box>
            {user.schoolName && (
              <Text className="mt-0.5 truncate text-[13px] text-white/75">
                {user.schoolName}
              </Text>
            )}
          </Box>
          <Icon
            icon="zi-chevron-right"
            size={20}
            aria-hidden="true"
            className="flex-shrink-0 text-white/75"
          />
        </button>
      </Box>

      {/* Điểm nhấn thị giác duy nhất: Khung Quét QR Điểm danh nổi kính mờ */}
      <Box className="-mt-6 px-4">
        <Box className="zattend-glass-card rounded-[24px] p-5">
          <Box className="flex items-center justify-between gap-2">
            <Text.Title
              size="normal"
              className="font-semibold tracking-[-0.02em] text-slate-900"
            >
              Điểm danh phiên học
            </Text.Title>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[12.5px] font-medium text-emerald-700">
              <span
                aria-hidden="true"
                className="relative flex h-2.5 w-2.5 items-center justify-center"
              >
                <span className="zattend-gps-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              GPS sẵn sàng
            </span>
          </Box>

          <Text className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Hướng camera quét mã QR động trên màn chiếu giảng viên để xác nhận
            có mặt tại phòng học.
          </Text>

          <Button
            fullWidth
            size="large"
            loading={isScanning}
            prefixIcon={<Icon icon="zi-qrline" aria-hidden="true" />}
            onClick={handleScanButtonClick}
            className="zattend-pressable mt-4 h-14 rounded-xl bg-[#0068ff] text-base font-semibold text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
          >
            {scanStage === 'gps'
              ? 'Đang lấy vị trí GPS…'
              : scanStage === 'submitting'
                ? 'Đang xác thực điểm danh…'
                : 'Quét mã QR điểm danh'}
          </Button>

          {lastCheckin && (
            <Box
              key={lastCheckin.time + lastCheckin.message}
              aria-live="polite"
              className={`zattend-reveal-up mt-4 rounded-xl border px-3.5 py-3 ${lastCheckin.isSuccess
                ? 'border-emerald-200/80 bg-emerald-50/50'
                : 'border-rose-200/80 bg-rose-50/50'
                }`}
            >
              <Box className="flex items-start gap-2.5">
                <Icon
                  icon={
                    lastCheckin.isSuccess
                      ? 'zi-check-circle-solid'
                      : 'zi-close-circle-solid'
                  }
                  aria-hidden="true"
                  className={`mt-0.5 flex-shrink-0 ${lastCheckin.isSuccess ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                />
                <Box className="min-w-0 flex-1">
                  <Text className="break-words text-sm font-semibold text-slate-900">
                    {lastCheckin.message}
                  </Text>
                  <Box className="tabular-nums mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-slate-600">
                    <span>{lastCheckin.time}</span>
                    {lastCheckin.isSuccess && (
                      <>
                        <span>Cách phòng {lastCheckin.distanceMeters}m</span>
                        <span className="font-medium text-emerald-700">
                          {lastCheckin.status === 'LATE'
                            ? 'Đi muộn'
                            : 'Đúng giờ'}
                        </span>
                      </>
                    )}
                  </Box>
                  {!lastCheckin.isSuccess && (
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={handleScanButtonClick}
                      className="zattend-pressable mt-2 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50"
                    >
                      <Icon icon="zi-qrline" size={14} aria-hidden="true" />
                      Quét lại
                    </button>
                  )}
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Danh sách lớp học dạng native full-bleed */}
      <Box className="mt-6">
        <Box className="mb-2 flex items-center justify-between px-4">
          <Text.Title
            size="small"
            className="tabular-nums font-semibold tracking-[-0.01em] text-slate-900"
          >
            Lớp học của tôi ({myClasses.length})
          </Text.Title>
          <button
            type="button"
            onClick={() => setActiveTab('classes')}
            className="rounded px-1 py-0.5 text-[13px] font-semibold text-[#0068ff] transition-colors hover:text-[#0052cc] active:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]"
          >
            Đăng ký thêm
          </button>
        </Box>

        {myClasses.length > 0 ? (
          <Box className="mx-4 overflow-hidden divide-y divide-slate-100 rounded-[20px] border border-slate-200/75 bg-white shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
            {myClasses.map((cls) => (
              <Box key={cls.id} className="px-4 py-3.5">
                <Box className="flex items-baseline justify-between gap-3">
                  <Text
                    translate="no"
                    className="text-[13px] font-semibold text-[#0068ff]"
                  >
                    {cls.code}
                  </Text>
                  <Text className="tabular-nums flex-shrink-0 text-[13px] font-medium text-slate-500">
                    Phòng <span translate="no">{cls.roomCode}</span>
                  </Text>
                </Box>
                <Text className="mt-0.5 break-words text-sm font-semibold text-slate-900">
                  {cls.name}
                </Text>
                <Text className="mt-0.5 truncate text-[13px] text-slate-500">
                  GV. {cls.lecturerName}
                </Text>
              </Box>
            ))}
          </Box>
        ) : (
          <Box className="mx-4 rounded-[20px] border border-slate-200/75 bg-white px-4 py-8 text-center shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)]">
            <Text className="text-sm text-slate-600">
              Bạn chưa đăng ký lớp học phần nào.
            </Text>
            <Button
              size="small"
              onClick={() => setActiveTab('classes')}
              className="zattend-pressable mt-3 rounded-lg bg-[#0068ff] font-medium text-white hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
            >
              Chọn lớp học ngay
            </Button>
          </Box>
        )}
      </Box>

      {/* Modal giải thích quyền truy cập Vị trí & Camera đúng chuẩn chính sách Zalo */}
      <Modal
        visible={showPermissionModal}
        title="Quyền truy cập Camera & Vị trí"
        description="Để đảm bảo minh bạch và chống điểm danh hộ, Z-Attend cần sử dụng:"
        onClose={() => setShowPermissionModal(false)}
        actions={[
          {
            text: 'Để sau',
            close: true,
            onClick: () => setShowPermissionModal(false),
          },
          {
            text: 'Đã hiểu & tiếp tục',
            highLight: true,
            onClick: () => {
              localStorage.setItem('zattend_perm_explained', 'true');
              setHasAcceptedPermissionInfo(true);
              setShowPermissionModal(false);
              executeScan();
            },
          },
        ]}
      >
        <Box className="space-y-2.5 pt-2 text-[13px] leading-relaxed text-slate-600">
          <Box className="flex items-start gap-2.5">
            <Icon
              icon="zi-camera"
              size={18}
              aria-hidden="true"
              className="mt-0.5 flex-shrink-0 text-[#0068ff]"
            />
            <p>
              <strong className="text-slate-900">Camera:</strong> Quét mã QR
              động hiển thị trên màn chiếu của giảng viên.
            </p>
          </Box>
          <Box className="flex items-start gap-2.5">
            <Icon
              icon="zi-location"
              size={18}
              aria-hidden="true"
              className="mt-0.5 flex-shrink-0 text-[#0068ff]"
            />
            <p>
              <strong className="text-slate-900">Vị trí (GPS):</strong> Chỉ thu
              thập tại thời điểm bấm điểm danh để xác thực bạn đang ngồi trong
              phạm vi phòng học.
            </p>
          </Box>
        </Box>
      </Modal>

      <Modal
        visible={showManualQrModal}
        title="Giả lập quét QR (Desktop Dev)"
        onClose={() => {
          setShowManualQrModal(false);
          setManualQrErrors({});
        }}
        actions={[
          {
            text: 'Hủy',
            close: true,
            onClick: () => {
              setShowManualQrModal(false);
              setManualQrErrors({});
            },
          },
          {
            text: 'Gửi check-in',
            highLight: true,
            onClick: () => {
              const nextErrors: { sessionId?: string; qrToken?: string } = {};
              if (!manualSessionId.trim()) {
                nextErrors.sessionId = 'Vui lòng nhập Session ID.';
              }
              if (!manualQrToken.trim()) {
                nextErrors.qrToken = 'Vui lòng nhập QR Token.';
              }
              if (Object.keys(nextErrors).length > 0) {
                setManualQrErrors(nextErrors);
                const firstBox = nextErrors.sessionId
                  ? manualSessionBoxRef.current
                  : manualTokenBoxRef.current;
                firstBox?.querySelector('input')?.focus();
                return;
              }
              setManualQrErrors({});
              setShowManualQrModal(false);
              submitCheckIn(manualSessionId.trim(), manualQrToken.trim());
            },
          },
        ]}
      >
        <Box className="overscroll-contain space-y-3 pt-2">
          <div ref={manualSessionBoxRef}>
            <Input
              label="Session ID"
              name="manualSessionId"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(manualQrErrors.sessionId)}
              placeholder="Nhập UUID phiên điểm danh…"
              value={manualSessionId}
              onChange={(e) => {
                setManualSessionId(e.target.value);
                if (e.target.value.trim()) {
                  setManualQrErrors((prev) => ({
                    ...prev,
                    sessionId: undefined,
                  }));
                }
              }}
            />
            {manualQrErrors.sessionId && (
              <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                {manualQrErrors.sessionId}
              </Text>
            )}
          </div>
          <div ref={manualTokenBoxRef}>
            <Input
              label="QR Token (Từ màn chiếu)"
              name="manualQrToken"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(manualQrErrors.qrToken)}
              placeholder="QR_…"
              value={manualQrToken}
              onChange={(e) => {
                setManualQrToken(e.target.value);
                if (e.target.value.trim()) {
                  setManualQrErrors((prev) => ({
                    ...prev,
                    qrToken: undefined,
                  }));
                }
              }}
            />
            {manualQrErrors.qrToken && (
              <Text role="alert" className="mt-1 text-[13px] text-rose-600">
                {manualQrErrors.qrToken}
              </Text>
            )}
          </div>
        </Box>
      </Modal>
    </Page >
  );
}
