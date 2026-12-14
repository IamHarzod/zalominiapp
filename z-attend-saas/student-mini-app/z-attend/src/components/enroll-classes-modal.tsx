import React, { useEffect, useState } from 'react';
import { Box, Button, Icon, Modal, Text, useSnackbar } from 'zmp-ui';
import apiService from '@/services/api.service';

interface AvailableClass {
  id: string;
  code: string;
  name: string;
  roomCode: string;
  lecturerName: string;
  tenKhoa?: string | null;
  cungKhoa?: boolean;
  isEnrolled: boolean;
}

interface EnrollClassesModalProps {
  visible: boolean;
  schoolName?: string;
  onClose: () => void;
  onEnrolled: () => void;
}

export const EnrollClassesModal: React.FC<EnrollClassesModalProps> = ({
  visible,
  schoolName,
  onClose,
  onEnrolled,
}) => {
  const [classes, setClasses] = useState<AvailableClass[]>([]);
  const [chiXemCungKhoa, setChiXemCungKhoa] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const { openSnackbar } = useSnackbar();

  const coLopCungKhoa = classes.some((c) => c.cungKhoa);
  const danhSachHienThi = chiXemCungKhoa
    ? classes.filter((c) => c.cungKhoa)
    : classes;

  const fetchAvailableClasses = async () => {
    try {
      const res = await apiService.get('/attendance/available-classes');
      setClasses(res.data.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (visible) {
      fetchAvailableClasses();
    }
  }, [visible]);

  const handleEnroll = async (classId: string) => {
    setLoadingId(classId);
    try {
      const res = await apiService.post('/attendance/enroll', { classId });
      openSnackbar({
        text: res.data.data.message || 'Đăng ký lớp thành công!',
        type: 'success',
      });
      await fetchAvailableClasses();
      onEnrolled();
    } catch (err: any) {
      openSnackbar({
        text: err?.response?.data?.message || 'Không thể đăng ký lớp học.',
        type: 'error',
      });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <Modal
      visible={visible}
      title="Đăng ký lớp học phần"
      description={
        schoolName
          ? `Các lớp đang mở tại ${schoolName}`
          : 'Chọn lớp học phần bạn đang theo học để bắt đầu điểm danh'
      }
      onClose={onClose}
      actions={[
        {
          text: 'Vào điểm danh ngay',
          highLight: true,
          close: true,
        },
      ]}
    >
      {coLopCungKhoa && (
        <Box className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => setChiXemCungKhoa(false)}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              !chiXemCungKhoa
                ? 'bg-[#0068ff] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Toàn trường ({classes.length})
          </button>
          <button
            type="button"
            onClick={() => setChiXemCungKhoa(true)}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              chiXemCungKhoa
                ? 'bg-[#0068ff] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            Khoa của tôi ({classes.filter((c) => c.cungKhoa).length})
          </button>
        </Box>
      )}

      <Box className="mt-2 max-h-80 divide-y divide-slate-100 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white">
        {danhSachHienThi.map((cls) => (
          <Box key={cls.id} className="p-3.5">
            <Box className="flex items-start justify-between gap-2">
              <Box className="min-w-0 flex-1">
                <Box className="flex items-center gap-1.5">
                  <Text className="text-[13px] font-semibold text-[#0068ff]">
                    {cls.code}
                  </Text>
                  {cls.cungKhoa && (
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0068ff]">
                      Cùng khoa
                    </span>
                  )}
                </Box>
                <Text className="mt-0.5 text-sm font-semibold text-slate-900">
                  {cls.name}
                </Text>
                <Text className="mt-0.5 text-[13px] text-slate-500">
                  Phòng {cls.roomCode} • {cls.lecturerName}
                  {cls.tenKhoa ? ` • ${cls.tenKhoa}` : ''}
                </Text>
              </Box>
            </Box>

            <Box className="mt-2.5">
              {cls.isEnrolled ? (
                <Button
                  size="small"
                  fullWidth
                  disabled
                  prefixIcon={<Icon icon="zi-check-circle" />}
                  className="rounded-lg bg-emerald-50 font-medium text-emerald-700"
                >
                  Đã đăng ký
                </Button>
              ) : (
                <Button
                  size="small"
                  fullWidth
                  loading={loadingId === cls.id}
                  onClick={() => handleEnroll(cls.id)}
                  className="rounded-lg bg-[#0068ff] font-medium text-white transition-colors"
                >
                  Đăng ký lớp này
                </Button>
              )}
            </Box>
          </Box>
        ))}

        {classes.length === 0 && (
          <Text className="py-6 text-center text-sm text-slate-500">
            Đang tải danh sách lớp học...
          </Text>
        )}
      </Box>
    </Modal>
  );
};
