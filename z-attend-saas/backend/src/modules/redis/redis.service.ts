import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const host = this.configService.get<string>('REDIS_HOST', 'localhost');
    const port = parseInt(this.configService.get<string>('REDIS_PORT', '6379'), 10);
    const password = this.configService.get<string>('REDIS_PASSWORD', 'zattend_redis_password');

    this.client = new Redis({
      host,
      port,
      password: password || undefined,
      retryStrategy: (times) => Math.min(times * 100, 3000),
      maxRetriesPerRequest: 3,
    });

    this.client.on('connect', () => {
      this.logger.log('⚡ Đã kết nối thành công tới Redis Server.');
    });

    this.client.on('error', (err) => {
      this.logger.error(`Lỗi kết nối Redis: ${err.message}`);
    });
  }

  onModuleDestroy() {
    this.client?.disconnect();
  }

  /**
   * Lưu Token QR Code theo cơ chế Token-as-Key gối đầu TTL (đổi mã mỗi 10s, TTL = 15s)
   * Key chuẩn: qr:token:{qrToken} -> sessionId
   */
  async setQrToken(sessionId: string, qrToken: string, ttlSeconds = 15): Promise<void> {
    const khoaToken = `qr:token:${qrToken}`;
    const khoaMoiNhat = `session:${sessionId}:qr:latest`;
    const khoaDanhSachToken = `session:${sessionId}:qr:tokens`;
    await Promise.all([
      this.client.set(khoaToken, sessionId, 'EX', ttlSeconds),
      this.client.set(khoaMoiNhat, qrToken, 'EX', ttlSeconds),
      this.client.sadd(khoaDanhSachToken, qrToken),
      this.client.expire(khoaDanhSachToken, Math.max(ttlSeconds * 2, 30)),
    ]);
  }

  /**
   * Tra cứu sessionId từ qrToken (Token-as-Key)
   */
  async layPhienTheoQrToken(qrToken: string): Promise<string | null> {
    return this.client.get(`qr:token:${qrToken}`);
  }

  /**
   * Kiểm tra qrToken có thuộc đúng phiên và còn nằm trong cửa sổ hợp lệ (TTL 15s) hay không
   */
  async isValidQrToken(sessionId: string, qrToken: string): Promise<boolean> {
    const phienId = await this.layPhienTheoQrToken(qrToken);
    return phienId === sessionId;
  }

  /**
   * Lấy Token QR Code mới nhất của phiên (dùng cho màn chiếu mới join)
   */
  async getQrToken(sessionId: string): Promise<string | null> {
    const khoaMoiNhat = `session:${sessionId}:qr:latest`;
    return this.client.get(khoaMoiNhat);
  }

  /**
   * Xóa toàn bộ Token QR Code khi kết thúc phiên (không dùng KEYS *)
   */
  async deleteQrToken(sessionId: string): Promise<void> {
    const khoaMoiNhat = `session:${sessionId}:qr:latest`;
    const khoaDanhSachToken = `session:${sessionId}:qr:tokens`;
    const danhSachToken = await this.client.smembers(khoaDanhSachToken);
    const danhSachKhoaXoa = [
      khoaMoiNhat,
      khoaDanhSachToken,
      ...danhSachToken.map((token) => `qr:token:${token}`),
    ];
    if (danhSachKhoaXoa.length > 0) {
      await this.client.del(...danhSachKhoaXoa);
    }
  }

  /**
   * Khóa phân tán chống spam (Distributed Lock)
   */
  async acquireLock(lockKey: string, ttlSeconds = 3): Promise<boolean> {
    const result = await this.client.set(lockKey, 'LOCKED', 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }

  async releaseLock(lockKey: string): Promise<void> {
    await this.client.del(lockKey);
  }
}
