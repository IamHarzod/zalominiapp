import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  User,
  ClassEnrollment,
  Classroom,
  TruongHoc,
  KhoaBoMon,
  HoSoSinhVien,
} from '../../entities';
import { ZaloModule } from '../zalo/zalo.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PhanQuyenGuard } from './guards/phan-quyen.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      ClassEnrollment,
      Classroom,
      TruongHoc,
      KhoaBoMon,
      HoSoSinhVien,
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'zattend_jwt_super_secret_key_2026_xyz'),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN', '7d') || '7d') as any,
        },
      }),
    }),
    ZaloModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard, PhanQuyenGuard],
  exports: [AuthService, JwtAuthGuard, PhanQuyenGuard, JwtModule],
})
export class XacThucModule {}
