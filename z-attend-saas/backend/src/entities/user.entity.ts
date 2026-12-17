import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TruongHoc } from './truong-hoc.entity';
import { KhoaBoMon } from './khoa-bo-mon.entity';
import { HoSoSinhVien } from './ho-so-sinh-vien.entity';
import { Classroom } from './classroom.entity';
import { ClassEnrollment } from './class-enrollment.entity';
import { AttendanceRecord } from './attendance-record.entity';
import { LeaveRequest } from './leave-request.entity';
import { Transaction } from './transaction.entity';

export enum UserRole {
  STUDENT = 'STUDENT',
  LECTURER = 'LECTURER',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING = 'PENDING',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: true, name: 'zalo_user_id' })
  zaloUserId: string | null;

  // Không đặt unique toàn cục vì 2 trường khác nhau có thể trùng MSSV;
  // ràng buộc UNIQUE(truong_hoc_id, ma_sinh_vien) được bảo vệ ở bảng ho_so_sinh_vien
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'student_code' })
  studentCode: string | null;

  @Column({ type: 'varchar', length: 20, unique: true, nullable: true, name: 'phone_number' })
  phoneNumber: string | null;

  @Column({ type: 'varchar', length: 150, unique: true, nullable: true, name: 'email' })
  email: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
    name: 'password_hash',
  })
  passwordHash: string | null;

  @Column({ type: 'varchar', length: 150, unique: true, nullable: true, name: 'email' })
  email: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
    name: 'password_hash',
  })
  passwordHash: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'lecturer_code' })
  lecturerCode: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true, name: 'verification_note' })
  verificationNote: string | null;

  @Column({ type: 'varchar', length: 150, name: 'full_name' })
  fullName: string;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'truong_hoc_id' })
  truongHocId: string | null;

  @ManyToOne(() => TruongHoc, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'truong_hoc_id' })
  truongHoc: TruongHoc | null;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'khoa_bo_mon_id' })
  khoaBoMonId: string | null;

  @ManyToOne(() => KhoaBoMon, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'khoa_bo_mon_id' })
  khoaBoMon: KhoaBoMon | null;

  @Column({ type: 'varchar', length: 200, nullable: true, name: 'school_name' })
  schoolName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'administrative_class' })
  administrativeClass: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'cohort' })
  cohort: string | null;

  @Column({ type: 'longtext', nullable: true, name: 'avatar_url' })
  avatarUrl: string | null;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.STUDENT,
  })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => HoSoSinhVien, (hoSo) => hoSo.nguoiDung)
  danhSachHoSoSinhVien: HoSoSinhVien[];

  @OneToMany(() => Classroom, (classroom) => classroom.lecturer)
  managedClassrooms: Classroom[];

  @OneToMany(() => ClassEnrollment, (enrollment) => enrollment.student)
  enrollments: ClassEnrollment[];

  @OneToMany(() => AttendanceRecord, (record) => record.student)
  attendanceRecords: AttendanceRecord[];

  @OneToMany(() => LeaveRequest, (request) => request.student)
  leaveRequests: LeaveRequest[];

  @OneToMany(() => Transaction, (trans) => trans.user)
  transactions: Transaction[];
}
