import * as dotenv from 'dotenv';
import * as path from 'path';
import { DataSource } from 'typeorm';
import {
  AttendanceRecord,
  AttendanceSession,
  BuoiHocBu,
  ClassEnrollment,
  Classroom,
  CoSoDayHoc,
  HoSoSinhVien,
  KhoaBoMon,
  LeaveRequest,
  LichDay,
  SubscriptionPlan,
  Transaction,
  TruongHoc,
  User,
  UserRole,
  UserStatus,
} from '../entities';
import { bamMatKhau } from '../modules/xac-thuc/utils/mat-khau.util';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

async function runSeedAuth() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@zattend.vn')
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminFullName = (
    process.env.ADMIN_FULL_NAME || 'Quản trị viên Z-Attend'
  ).trim();
  const adminPhone = (process.env.ADMIN_PHONE || '0900000001').trim();

  const demoLecturerEmail = (
    process.env.DEMO_LECTURER_EMAIL || 'giangvien@zattend.vn'
  )
    .trim()
    .toLowerCase();
  const demoLecturerPassword =
    process.env.DEMO_LECTURER_PASSWORD || 'GiangVien@123';

  const dataSource = new DataSource({
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    username: process.env.DB_USER || 'zattend_user',
    password: process.env.DB_PASSWORD || 'zattend_secret_password',
    database: process.env.DB_NAME || 'zattend_db',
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
    synchronize: true,
  });

  await dataSource.initialize();
  try {
    const userRepo = dataSource.getRepository(User);

    // 1. Tạo hoặc cập nhật tài khoản Admin đầu tiên từ .env
    let admin = await userRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('LOWER(u.email) = :email OR u.role = :role', {
        email: adminEmail,
        role: UserRole.ADMIN,
      })
      .getOne();

    if (!admin) {
      admin = userRepo.create({
        zaloUserId: null,
        fullName: adminFullName,
        email: adminEmail,
        phoneNumber: adminPhone,
        passwordHash: bamMatKhau(adminPassword),
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
      });
      await userRepo.save(admin);
      console.log(`✅ Đã tạo tài khoản ADMIN: ${adminEmail}`);
    } else {
      admin.email = admin.email || adminEmail;
      admin.passwordHash = bamMatKhau(adminPassword);
      admin.status = UserStatus.ACTIVE;
      await userRepo.save(admin);
      console.log(`✅ Đã cập nhật mật khẩu cho ADMIN: ${admin.email}`);
    }

    // 2. Gán Email/Mật khẩu cho tài khoản giảng viên mẫu cũ (demo_lecturer_01) nếu có trong DB
    const demoLecturer = await userRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.zaloUserId = :zaloUserId', { zaloUserId: 'demo_lecturer_01' })
      .getOne();

    if (demoLecturer) {
      const emailTrung = await userRepo.findOne({
        where: { email: demoLecturerEmail },
      });
      if (!emailTrung || emailTrung.id === demoLecturer.id) {
        demoLecturer.email = demoLecturerEmail;
      }
      demoLecturer.passwordHash = bamMatKhau(demoLecturerPassword);
      demoLecturer.status = UserStatus.ACTIVE;
      await userRepo.save(demoLecturer);
      console.log(
        `✅ Đã gắn thông tin đăng nhập cho giảng viên cũ (demo_lecturer_01): ${demoLecturer.email}`,
      );
    } else {
      console.log(
        'ℹ️ Không tìm thấy tài khoản demo_lecturer_01 cũ trong CSDL (bỏ qua bước migration demo).',
      );
    }
  } finally {
    await dataSource.destroy();
  }
}

runSeedAuth().catch((err) => {
  console.error('❌ Lỗi khi chạy seed:auth:', err?.message || err);
  process.exit(1);
});
