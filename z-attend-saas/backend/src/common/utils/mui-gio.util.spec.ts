import {
  layNgayHienTaiVN,
  layThuHienTaiVN,
  tinhSoPhutTre,
} from './mui-gio.util';

describe('mui-gio.util (Asia/Ho_Chi_Minh UTC+7)', () => {
  it('tính đúng ngày và thứ VN khi UTC là 18:30 (tức 01:30 sáng hôm sau ở VN)', () => {
    // 2026-12-13T18:30:00Z = 2026-12-14T01:30:00+07:00 (Thứ 2)
    const moc = new Date('2026-12-13T18:30:00.000Z');
    expect(layNgayHienTaiVN(moc)).toBe('2026-12-14');
    expect(layThuHienTaiVN(moc)).toBe(2);
  });

  it('trả về 8 cho Chủ Nhật theo quy ước Việt Nam', () => {
    // 2026-12-13T05:00:00Z = 2026-12-13T12:00:00+07:00 (Chủ Nhật)
    const chuNhat = new Date('2026-12-13T05:00:00.000Z');
    expect(layThuHienTaiVN(chuNhat)).toBe(8);
  });

  it('tính chính xác số phút trễ từ thời điểm bắt đầu phiên', () => {
    const batDau = new Date('2026-12-14T01:00:00.000Z');
    const hienTai = new Date('2026-12-14T01:20:00.000Z');
    expect(tinhSoPhutTre(batDau, hienTai)).toBe(20);
  });
});
