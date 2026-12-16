import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, Input, Modal, Text, useSnackbar } from 'zmp-ui';
import { useAtomValue, useSetAtom } from 'jotai';
import {
  accessTokenAtom,
  tempTokenAtom,
  userAtom,
} from '@/state/auth.state';
import apiService from '@/services/api.service';
import {
  getZaloAccessTokenSafe,
  getZaloPhoneTokenSafe,
} from '@/services/zalo.service';
import { SearchableSelectSheet } from './searchable-select-sheet';

const FALLBACK_SCHOOL_OPTIONS = [
  {
    value: 'Trường Đại học Công nghệ Thông tin (UIT)',
    label: 'ĐH Công nghệ Thông tin (UIT)',
  },
  {
    value: 'Trường Đại học Bách Khoa (HCMUT)',
    label: 'ĐH Bách Khoa (HCMUT)',
  },
];

interface OnboardingModalProps {
  visible: boolean;
  defaultName?: string;
  onSuccess: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  visible,
  defaultName = '',
  onSuccess,
}) => {
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [truongHocId, setTruongHocId] = useState('');
  const [khoaBoMonId, setKhoaBoMonId] = useState('');
  const [schoolName, setSchoolName] = useState('Trường Đại học Công nghệ Thông tin (UIT)');
  const [administrativeClass, setAdministrativeClass] = useState('');
  const [cohort, setCohort] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [fullName, setFullName] = useState(defaultName);
  const [loading, setLoading] = useState(false);

  const tempToken = useAtomValue(tempTokenAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);
  const setUser = useSetAtom(userAtom);
  const { openSnackbar } = useSnackbar();

  useEffect(() => {
    if (!visible) return;
    apiService
      .get('/truong-hoc')
      .then((res) => {
        const list = res.data.data || [];
        setDanhSachTruong(list);
        if (list.length > 0 && !truongHocId) {
          setTruongHocId(list[0].id);
          setSchoolName(list[0].tenTruong);
          if (list[0].danhSachKhoa?.length > 0) {
            setKhoaBoMonId(list[0].danhSachKhoa[0].id);
          }
        }
      })
      .catch(() => {
        // Fallback giữ schoolName mặc định nếu backend chưa sẵn sàng
      });
  }, [visible]);

  const danhSachKhoa = useMemo(
    () =>
      danhSachTruong.find((t) => t.id === truongHocId)?.danhSachKhoa || [],
    [danhSachTruong, truongHocId],
  );

  const truongOptions = useMemo(
    () =>
      danhSachTruong.map((t) => ({
        value: t.id,
        label: t.tenTruong,
        subLabel: t.maTruong,
      })),
    [danhSachTruong],
  );

  const khoaOptions = useMemo(
    () =>
      danhSachKhoa.map((k: any) => ({
        value: k.id,
        label: k.tenKhoa,
        subLabel: k.maKhoa,
      })),
    [danhSachKhoa],
  );

  useEffect(() => {
    if (defaultName && !fullName) {
      setFullName(defaultName);
    }
  }, [defaultName]);

  const handleBindAccount = async () => {
    if (
      !schoolName.trim() ||
      !administrativeClass.trim() ||
      !cohort.trim() ||
      !studentCode.trim() ||
      !fullName.trim()
    ) {
      openSnackbar({
        text: 'Vui lòng khai báo đầy đủ Trường, Lớp, Khóa học, MSSV và Họ tên!',
        type: 'warning',
      });
      return;
    }

    setLoading(true);
    try {
      const [zaloAccessToken, phoneToken] = await Promise.all([
        getZaloAccessTokenSafe(),
        getZaloPhoneTokenSafe(),
      ]);
      const response = await apiService.post(
        '/auth/student/bind-profile',
        {
          truongHocId: truongHocId || undefined,
          khoaBoMonId: khoaBoMonId || undefined,
          schoolName: schoolName.trim(),
          administrativeClass: administrativeClass.trim(),
          cohort: cohort.trim(),
          studentCode: studentCode.trim(),
          fullName: fullName.trim(),
          phoneToken,
          zaloAccessToken,
        },
        {
          headers: {
            Authorization: `Bearer ${tempToken}`,
          },
        },
      );

      const { accessToken, user } = response.data.data;
      localStorage.setItem('zattend_access_token', accessToken);
      setAccessToken(accessToken);
      setUser(user);

      openSnackbar({
        text: 'Khai báo thông tin sinh viên thành công!',
        type: 'success',
      });
      onSuccess();
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ||
        error?.message ||
        'Không thể cập nhật thông tin. Vui lòng thử lại.';
      openSnackbar({
        text: errMsg,
        type: 'error',
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      title="Khai báo thông tin sinh viên"
      description="Liên kết trường, lớp và MSSV để bắt đầu điểm danh."
    >
      <Box className="space-y-3 pt-2">
        <Box>
          {danhSachTruong.length > 0 ? (
            <SearchableSelectSheet
              label="Trường đang theo học"
              placeholder="Chọn trường đại học…"
              value={truongHocId}
              options={truongOptions}
              onChange={(id) => {
                setTruongHocId(id);
                const truong = danhSachTruong.find((t) => t.id === id);
                if (truong) {
                  setSchoolName(truong.tenTruong);
                  setKhoaBoMonId(truong.danhSachKhoa?.[0]?.id || '');
                }
              }}
            />
          ) : (
            <SearchableSelectSheet
              label="Trường đang theo học"
              placeholder="Chọn trường đại học…"
              value={schoolName}
              options={FALLBACK_SCHOOL_OPTIONS}
              onChange={(val) => setSchoolName(val)}
            />
          )}
        </Box>

        {danhSachKhoa.length > 0 && (
          <Box>
            <SearchableSelectSheet
              label="Khoa / Ngành học"
              placeholder="Chọn khoa / ngành…"
              value={khoaBoMonId}
              options={khoaOptions}
              onChange={(val) => setKhoaBoMonId(val)}
            />
          </Box>
        )}

        <Box className="grid grid-cols-2 gap-2.5">
          <Box>
            <Text className="mb-1 text-[13px] font-medium text-slate-700">
              Lớp sinh hoạt
            </Text>
            <Input
              placeholder="VD: KTPM2021"
              value={administrativeClass}
              onChange={(e) => setAdministrativeClass(e.target.value)}
            />
          </Box>
          <Box>
            <Text className="mb-1 text-[13px] font-medium text-slate-700">
              Khóa học
            </Text>
            <Input
              placeholder="VD: K16, K23"
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
            />
          </Box>
        </Box>

        <Box>
          <Text className="mb-1 text-[13px] font-medium text-slate-700">
            Mã số sinh viên (MSSV)
          </Text>
          <Input
            placeholder="Ví dụ: 2021001"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            value={studentCode}
            onChange={(e) => setStudentCode(e.target.value)}
          />
        </Box>

        <Box>
          <Text className="mb-1 text-[13px] font-medium text-slate-700">
            Họ và tên
          </Text>
          <Input
            placeholder="Ví dụ: Nguyễn Văn A"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </Box>

        <Button
          fullWidth
          loading={loading}
          onClick={handleBindAccount}
          className="mt-2 h-11 rounded-xl bg-[#0068ff] text-sm font-semibold text-white transition-colors"
        >
          Hoàn tất & chọn lớp học
        </Button>
      </Box>
    </Modal>
  );
};
