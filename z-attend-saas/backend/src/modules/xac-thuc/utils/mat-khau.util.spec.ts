import { bamMatKhau, kiemTraMatKhau } from './mat-khau.util';

describe('mat-khau.util', () => {
  it('băm mật khẩu và xác thực đúng với mật khẩu gốc', () => {
    const hash = bamMatKhau('Admin@123');
    expect(hash).toContain(':');
    expect(kiemTraMatKhau('Admin@123', hash)).toBe(true);
    expect(kiemTraMatKhau('SaiMatKhau', hash)).toBe(false);
  });

  it('trả về false nếu hash rỗng hoặc sai định dạng', () => {
    expect(kiemTraMatKhau('Admin@123', null)).toBe(false);
    expect(kiemTraMatKhau('Admin@123', 'invalid-format')).toBe(false);
  });
});

