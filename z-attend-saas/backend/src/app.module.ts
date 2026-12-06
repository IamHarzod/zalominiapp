import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {
  User,
  Classroom,
  ClassEnrollment,
  AttendanceSession,
  AttendanceRecord,
  LeaveRequest,
  SubscriptionPlan,
  Transaction,
} from './entities';
import { RedisModule } from './modules/redis/redis.module';
import { ZaloModule } from './modules/zalo/zalo.module';
import { AuthModule } from './modules/auth/auth.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { AiAssistantModule } from './modules/ai-assistant/ai-assistant.module';
import { LeaveRequestsModule } from './modules/leave-requests/leave-requests.module';
import { ClassroomsModule } from './modules/classrooms/classrooms.module';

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
          User,
          Classroom,
          ClassEnrollment,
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
    AuthModule,
    AttendanceModule,
    AiAssistantModule,
    LeaveRequestsModule,
    ClassroomsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
