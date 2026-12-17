import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const KEY_LENGTH = 64;

/**
 * Băm mật khẩu bằng Node.js crypto.scrypt + salt ngẫu nhiên 16 byte.
 * Định dạng lưu: `<salt_hex>:<derived_key_hex>`
 */
export function bamMatKhau(matKhauTho: string): string {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(matKhauTho, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derivedKey}`;
}

/**
 * Đối chiếu mật khẩu thô với chuỗi đã băm bằng timingSafeEqual chống timing attack.
 */
export function kiemTraMatKhau(
  matKhauTho: string,
  matKhauDaBam: string | null | undefined,
): boolean {
  if (!matKhauDaBam || !matKhauDaBam.includes(':')) {
    return false;
  }
  const [salt, storedHex] = matKhauDaBam.split(':');
  if (!salt || !storedHex) return false;

  const storedBuf = Buffer.from(storedHex, 'hex');
  const derivedBuf = scryptSync(matKhauTho, salt, storedBuf.length);
  if (storedBuf.length !== derivedBuf.length) {
    return false;
  }
  return timingSafeEqual(storedBuf, derivedBuf);
}

