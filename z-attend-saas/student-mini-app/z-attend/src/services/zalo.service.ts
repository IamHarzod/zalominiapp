import {
  getAccessToken,
  getPhoneNumber,
  scanQRCode,
  getLocation,
  chooseImage,
} from 'zmp-sdk/apis';

export function isRunningInZaloApp(): boolean {
  if (typeof window === 'undefined') return false;
  const isLocalhost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  // Khi deploy lên Zalo Mini App (h5.zdn.vn trên cả iOS WKWebView lẫn Android), luôn chạy SDK Zalo thật
  if (!isLocalhost) return true;
  return /Zalo/i.test(navigator.userAgent) || !!(window as any).ZaloJavaScriptInterface;
}

export function getDevMockAccountKey(): string {
  return localStorage.getItem('zattend_dev_account') || 'sv_web_01';
}

export function setDevMockAccountKey(key: string): void {
  const clean = key.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'sv_web_01';
  localStorage.setItem('zattend_dev_account', clean);
}

export async function getZaloAccessTokenSafe(): Promise<string> {
  if (!isRunningInZaloApp()) return `test_${getDevMockAccountKey()}`;
  const token = await getAccessToken({});
  if (!token) {
    throw new Error('Không thể lấy Zalo Access Token. Vui lòng cấp quyền đăng nhập Zalo.');
  }
  return token;
}

export async function getZaloPhoneTokenSafe(): Promise<string> {
  if (!isRunningInZaloApp()) {
    const key = getDevMockAccountKey();
    // Sinh SĐT giả duy nhất theo từng mã tài khoản Dev trên localhost để không bị trùng khi test nhiều SV
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) % 100000000;
    }
    return `09${String(hash).padStart(8, '0')}`;
  }
  const res = await getPhoneNumber({});
  if (!res?.token) {
    throw new Error(
      'Bắt buộc cấp quyền Số điện thoại Zalo để xác thực danh tính sinh viên.',
    );
  }
  return res.token;
}

export async function getZaloLocationTokenSafe(): Promise<{
  lat: number;
  long: number;
}> {
  if (!isRunningInZaloApp()) {
    return { lat: 10.7769, long: 106.7009 };
  }
  try {
    const res: any = await getLocation({});
    if (res?.latitude && res?.longitude) {
      return {
        lat: Number(res.latitude),
        long: Number(res.longitude),
      };
    }
  } catch {
    // Thử fallback sang HTML5 Geolocation thật của điện thoại
  }

  return new Promise((resolve, reject) => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            long: Number(pos.coords.longitude.toFixed(6)),
          }),
        () =>
          reject(
            new Error(
              'Không lấy được vị trí GPS. Vui lòng bật Định vị (Location) cho Zalo.',
            ),
          ),
        { enableHighAccuracy: true, timeout: 8000 },
      );
    } else {
      reject(new Error('Thiết bị không hỗ trợ định vị GPS.'));
    }
  });
}

export async function scanAttendanceQR(): Promise<{
  sessionId: string;
  qrToken: string;
} | null> {
  if (!isRunningInZaloApp()) {
    throw new Error('DESKTOP_BROWSER_MODE');
  }

  const { content } = await scanQRCode({});
  if (!content) return null;

  if (content.startsWith('{')) {
    const parsed = JSON.parse(content);
    return { sessionId: parsed.sessionId, qrToken: parsed.qrToken };
  }
  const [sessionId, qrToken] = content.split('|');
  return { sessionId, qrToken };
}

export async function pickEvidenceImages(): Promise<string[]> {
  try {
    const { filePaths } = await chooseImage({
      count: 1,
      sourceType: ['album', 'camera'],
    });
    return filePaths || [];
  } catch {
    return [];
  }
}

