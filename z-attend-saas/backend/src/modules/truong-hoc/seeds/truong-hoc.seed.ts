export interface DuLieuTruongSeed {
  maTruong: string;
  tenTruong: string;
  diaChi: string;
  khoa: Array<{ maKhoa: string; tenKhoa: string }>;
}

/**
 * Chỉ giữ tối thiểu 3 trường demo khi CSDL hoàn toàn trống.
 * Danh sách trường/khoa thực tế được quản trị trực tiếp trong DB qua Web Admin & Import Excel.
 */
export const DU_LIEU_TRUONG_KHOI_TAO: DuLieuTruongSeed[] = [
  {
    maTruong: 'UIT',
    tenTruong: 'Trường Đại học Công nghệ Thông tin (UIT)',
    diaChi: 'Khu phố 6, P. Linh Trung, TP. Thủ Đức, TP.HCM',
    khoa: [
      { maKhoa: 'CNPM', tenKhoa: 'Khoa Công nghệ Phần mềm' },
      { maKhoa: 'KHMT', tenKhoa: 'Khoa Khoa học Máy tính' },
      { maKhoa: 'HTTT', tenKhoa: 'Khoa Hệ thống Thông tin' },
    ],
  },
  {
    maTruong: 'HUST',
    tenTruong: 'Đại học Bách khoa Hà Nội (HUST)',
    diaChi: 'Số 1 Đại Cồ Việt, Quận Hai Bà Trưng, Hà Nội',
    khoa: [
      { maKhoa: 'SOICT', tenKhoa: 'Trường Công nghệ Thông tin và Truyền thông' },
      { maKhoa: 'SEEE', tenKhoa: 'Trường Điện - Điện tử' },
    ],
  },
  {
    maTruong: 'HCMUT',
    tenTruong: 'Trường Đại học Bách Khoa (HCMUT)',
    diaChi: '268 Lý Thường Kiệt, Quận 10, TP.HCM',
    khoa: [
      { maKhoa: 'KHMT', tenKhoa: 'Khoa Khoa học và Kỹ thuật Máy tính' },
      { maKhoa: 'DIEN', tenKhoa: 'Khoa Điện - Điện tử' },
    ],
  },
];
