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
   * Lưu Token QR Code với cửa sổ trễ 5s (TTL = 15s cho chu kỳ xoay 10s)
   * Giúp token hiện tại và token liền trước cùng hợp lệ trong 5s chuyển giao
   */
  async setQrToken(sessionId: string, qrToken: string, ttlSeconds = 15): Promise<void> {
    const tokenKey = `session:${sessionId}:qr:${qrToken}`;
    const latestKey = `session:${sessionId}:qr:latest`;
    await Promise.all([
      this.client.set(tokenKey, '1', 'EX', ttlSeconds),
      this.client.set(latestKey, qrToken, 'EX', ttlSeconds),
    ]);
  }

  /**
   * Kiểm tra qrToken có còn nằm trong cửa sổ hợp lệ (TTL 15s) hay không
   */
  async isValidQrToken(sessionId: string, qrToken: string): Promise<boolean> {
    const tokenKey = `session:${sessionId}:qr:${qrToken}`;
    const exists = await this.client.exists(tokenKey);
    return exists === 1;
  }

  /**
   * Lấy Token QR Code mới nhất của phiên (dùng cho màn chiếu mới join)
   */
  async getQrToken(sessionId: string): Promise<string | null> {
    const latestKey = `session:${sessionId}:qr:latest`;
    return this.client.get(latestKey);
  }

  /**
   * Xóa toàn bộ Token QR Code khi kết thúc phiên
   */
  async deleteQrToken(sessionId: string): Promise<void> {
    const pattern = `session:${sessionId}:qr:*`;
    const keys = await this.client.keys(pattern);
    if (keys.length > 0) {
      await this.client.del(...keys);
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
