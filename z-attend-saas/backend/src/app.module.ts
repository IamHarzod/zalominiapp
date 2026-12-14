import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {
  TruongHoc,
  KhoaBoMon,
  HoSoSinhVien,
  User,
  CoSoDayHoc,
  Classroom,
  ClassEnrollment,
  LichDay,
  BuoiHocBu,
  AttendanceSession,
  AttendanceRecord,
  LeaveRequest,
  SubscriptionPlan,
  Transaction,
} from './entities';
import { RedisModule } from './modules/redis/redis.module';
import { ZaloModule } from './modules/zalo/zalo.module';
import { XacThucModule } from './modules/xac-thuc/xac-thuc.module';
import { DiemDanhModule } from './modules/diem-danh/diem-danh.module';
import { TroLyAiModule } from './modules/tro-ly-ai/tro-ly-ai.module';
import { DonXinNghiModule } from './modules/don-xin-nghi/don-xin-nghi.module';
import { LopHocModule } from './modules/lop-hoc/lop-hoc.module';
import { CoSoDayHocModule } from './modules/co-so-day-hoc/co-so-day-hoc.module';
import { HocVienModule } from './modules/hoc-vien/hoc-vien.module';
import { LichDayModule } from './modules/lich-day/lich-day.module';
import { HocBuModule } from './modules/hoc-bu/hoc-bu.module';
import { TruongHocModule } from './modules/truong-hoc/truong-hoc.module';
import { HoSoSinhVienModule } from './modules/ho-so-sinh-vien/ho-so-sinh-vien.module';

@Module({
  imports: [
    // Đọc file .env duy nhất từ thư mục gốc z-attend-saas
    ConfigModule.forRoot({
      envFilePath: '../.env',
      isGlobal: true,
    }),
    // Cấu hình TypeORM kết nối MySQL container
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: parseInt(config.get<string>('DB_PORT', '3306'), 10),
        username: config.get<string>('DB_USER', 'zattend_user'),
        password: config.get<string>('DB_PASSWORD', 'zattend_secret_password'),
        database: config.get<string>('DB_NAME', 'zattend_db'),
        entities: [
          TruongHoc,
          KhoaBoMon,
          HoSoSinhVien,
          User,
          CoSoDayHoc,
          Classroom,
          ClassEnrollment,
          LichDay,
          BuoiHocBu,
          AttendanceSession,
          AttendanceRecord,
          LeaveRequest,
          SubscriptionPlan,
          Transaction,
        ],
        synchronize: true, // Tự động sync table trong môi trường dev
        logging: ['error', 'warn'],
      }),
    }),
    // Core Infrastructure Modules
    RedisModule,
    // Nghiệp vụ Lab 1, Lab 2, Lab 4 & Lab 5
    ZaloModule,
    XacThucModule,
    DiemDanhModule,
    TroLyAiModule,
    DonXinNghiModule,
    LopHocModule,
    CoSoDayHocModule,
    HocVienModule,
    LichDayModule,
    HocBuModule,
    TruongHocModule,
    HoSoSinhVienModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
