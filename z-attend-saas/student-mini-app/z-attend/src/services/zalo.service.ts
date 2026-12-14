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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const QR_TOKEN_REGEX = /^QR_[A-Za-z0-9_-]{8,}$/;

export class AttendanceQrError extends Error {
  code: 'INVALID_QR' | 'CAMERA_ERROR' | 'GPS_TIMEOUT' | 'DESKTOP_BROWSER_MODE';

  constructor(
    code: 'INVALID_QR' | 'CAMERA_ERROR' | 'GPS_TIMEOUT' | 'DESKTOP_BROWSER_MODE',
    message: string,
  ) {
    super(message);
    this.name = 'AttendanceQrError';
    this.code = code;
  }
}

export function parseAttendanceQrContent(rawContent: string): {
  sessionId: string;
  qrToken: string;
} {
  const trimmed = rawContent.trim();
  let sessionId = '';
  let qrToken = '';

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      sessionId = typeof parsed?.sessionId === 'string' ? parsed.sessionId.trim() : '';
      qrToken = typeof parsed?.qrToken === 'string' ? parsed.qrToken.trim() : '';
    } catch {
      throw new AttendanceQrError(
        'INVALID_QR',
        'Mã QR không phải mã điểm danh Z-Attend. Vui lòng quét mã QR trên màn chiếu của giảng viên.',
      );
    }
  } else {
    const parts = trimmed.split('|');
    if (parts.length === 2) {
      sessionId = parts[0].trim();
      qrToken = parts[1].trim();
    }
  }

  if (!UUID_REGEX.test(sessionId) || !QR_TOKEN_REGEX.test(qrToken)) {
    throw new AttendanceQrError(
      'INVALID_QR',
      'Mã QR không phải mã điểm danh Z-Attend. Vui lòng quét mã QR trên màn chiếu của giảng viên.',
    );
  }

  return { sessionId, qrToken };
}

function withTimeout<T>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new AttendanceQrError('GPS_TIMEOUT', errorMessage));
    }, ms);

    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export async function getZaloLocationTokenSafe(): Promise<{
  lat: number;
  long: number;
}> {
  if (!isRunningInZaloApp()) {
    return { lat: 10.7769, long: 106.7009 };
  }

  // Bước 1: Thử Zalo SDK getLocation với timeout cứng 3 giây để không bao giờ treo
  try {
      const res: any = await withTimeout(
        getLocation({}),
        3000,
        'Zalo getLocation timeout',
      );
      const lat = Number(res?.latitude);
      const long = Number(res?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(long) && (lat !== 0 || long !== 0)) {
        return { lat, long };
      }
    } catch {
      // Fallback sang HTML5 Geolocation của điện thoại
    }

    // Bước 2: Fallback HTML5 Geolocation kèm timeout cứng 6 giây (kể cả khi WebView không gọi callback)
    return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
          reject(
            new AttendanceQrError(
              'GPS_TIMEOUT',
              'Thiết bị không hỗ trợ định vị GPS.',
            ),
          );
          return;
        }

        let settled = false;
        const guardTimer = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          reject(
            new AttendanceQrError(
              'GPS_TIMEOUT',
              'Quá thời gian lấy vị trí GPS. Vui lòng bật Định vị (Location) cho Zalo và thử lại.',
            ),
          );
        }, 6500);

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(guardTimer);
            resolve({
              lat: Number(pos.coords.latitude.toFixed(6)),
              long: Number(pos.coords.longitude.toFixed(6)),
            });
          },
          () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(guardTimer);
            reject(
              new AttendanceQrError(
                'GPS_TIMEOUT',
                'Không lấy được vị trí GPS. Vui lòng bật Định vị (Location) cho Zalo và thử lại.',
              ),
            );
          },
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 15000 },
        );
      });
  }

function isUserCancelledScan(err: any): boolean {
    const code = Number(err?.code);
    const msg = String(err?.message || '').toLowerCase();
    return (
      code === -1401 ||
      code === -201 ||
      msg.includes('cancel') ||
      msg.includes('hủy') ||
      msg.includes('huỷ') ||
      msg.includes('close')
    );
  }

  export async function scanAttendanceQR(): Promise<{
    sessionId: string;
    qrToken: string;
  } | null> {
    if (!isRunningInZaloApp()) {
      throw new AttendanceQrError('DESKTOP_BROWSER_MODE', 'DESKTOP_BROWSER_MODE');
    }

    let content = '';
    try {
      const res = await scanQRCode({});
      content = typeof res?.content === 'string' ? res.content : '';
    } catch (err: any) {
      if (isUserCancelledScan(err)) {
        return null;
      }
      throw new AttendanceQrError(
        'CAMERA_ERROR',
        'Không thể mở Camera quét mã QR. Vui lòng cấp quyền Camera cho Zalo.',
      );
    }

    if (!content.trim()) return null;

    return parseAttendanceQrContent(content);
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

