import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { TruongHoc } from './truong-hoc.entity';
import { KhoaBoMon } from './khoa-bo-mon.entity';
import { ClassEnrollment } from './class-enrollment.entity';
import { AttendanceSession } from './attendance-session.entity';
import { LeaveRequest } from './leave-request.entity';
import { CoSoDayHoc } from './co-so-day-hoc.entity';
import { LichDay } from './lich-day.entity';
import { BuoiHocBu } from './buoi-hoc-bu.entity';

@Entity('classrooms')
export class Classroom {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 36, name: 'lecturer_id' })
  lecturerId: string;

  @ManyToOne(() => User, (user) => user.managedClassrooms, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'lecturer_id' })
  lecturer: User;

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

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'co_so_id' })
  coSoId: string | null;

  @ManyToOne(() => CoSoDayHoc, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'co_so_id' })
  coSoDayHoc: CoSoDayHoc | null;

  @Column({ type: 'varchar', length: 50, name: 'room_code' })
  roomCode: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, name: 'default_lat' })
  defaultLat: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, name: 'default_long' })
  defaultLong: number;

  @Column({ type: 'int', default: 30, name: 'allowed_radius' })
  allowedRadius: number;

  @Column({ type: 'int', default: 15, name: 'total_sessions' })
  totalSessions: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @OneToMany(() => ClassEnrollment, (enrollment) => enrollment.classroom)
  enrollments: ClassEnrollment[];

  @OneToMany(() => AttendanceSession, (session) => session.classroom)
  sessions: AttendanceSession[];

  @OneToMany(() => LeaveRequest, (request) => request.classroom)
  leaveRequests: LeaveRequest[];

  @OneToMany(() => LichDay, (lich) => lich.lopHoc)
  danhSachLichDay: LichDay[];

  @OneToMany(() => BuoiHocBu, (buoi) => buoi.lopHoc)
  danhSachBuoiHocBu: BuoiHocBu[];
}
