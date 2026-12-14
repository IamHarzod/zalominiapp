/**
 * Tiện ích xử lý ngày giờ nhất quán theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7)
 */
const LECH_MUI_GIO_VN_MS = 7 * 60 * 60 * 1000;

export function layGioVietNam(mocThoiGian: Date = new Date()): Date {
  return new Date(mocThoiGian.getTime() + LECH_MUI_GIO_VN_MS);
}

/**
 * Trả về thứ trong tuần theo quy ước Việt Nam:
 * 2 = Thứ 2, 3 = Thứ 3, ..., 7 = Thứ 7, 8 = Chủ Nhật
 */
export function layThuHienTaiVN(mocThoiGian: Date = new Date()): number {
  const gioVN = layGioVietNam(mocThoiGian);
  const thuJS = gioVN.getUTCDay(); // 0 = CN, 1 = T2, ..., 6 = T7
  return thuJS === 0 ? 8 : thuJS + 1;
}

/**
 * Trả về chuỗi ngày YYYY-MM-DD theo múi giờ Việt Nam (UTC+7)
 */
export function layNgayHienTaiVN(mocThoiGian: Date = new Date()): string {
  const gioVN = layGioVietNam(mocThoiGian);
  const nam = gioVN.getUTCFullYear();
  const thang = String(gioVN.getUTCMonth() + 1).padStart(2, '0');
  const ngay = String(gioVN.getUTCDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
}

/**
 * Tính số phút đã trôi qua kể từ thời điểm mở phiên
 */
export function tinhSoPhutTre(
  thoiDiemBatDau: Date | string,
  thoiDiemHienTai: Date = new Date(),
): number {
  const batDauMs = new Date(thoiDiemBatDau).getTime();
  return (thoiDiemHienTai.getTime() - batDauMs) / (1000 * 60);
}
