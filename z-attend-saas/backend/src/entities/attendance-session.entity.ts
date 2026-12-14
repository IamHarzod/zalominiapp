import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Classroom } from './classroom.entity';
import { AttendanceRecord } from './attendance-record.entity';
import { CoSoDayHoc } from './co-so-day-hoc.entity';
import { LichDay } from './lich-day.entity';
import { BuoiHocBu } from './buoi-hoc-bu.entity';

export enum SessionStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

@Entity('attendance_sessions')
export class AttendanceSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, name: 'class_id' })
  classId: string;

  @ManyToOne(() => Classroom, (classroom) => classroom.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id' })
  classroom: Classroom;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'co_so_id' })
  coSoId: string | null;

  @ManyToOne(() => CoSoDayHoc, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'co_so_id' })
  coSoDayHoc: CoSoDayHoc | null;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'lich_day_id' })
  lichDayId: string | null;

  @ManyToOne(() => LichDay, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'lich_day_id' })
  lichDay: LichDay | null;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'buoi_hoc_bu_id' })
  buoiHocBuId: string | null;

  @ManyToOne(() => BuoiHocBu, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'buoi_hoc_bu_id' })
  buoiHocBu: BuoiHocBu | null;

  @Column({ type: 'varchar', length: 200, nullable: true, name: 'ten_co_so_snapshot' })
  tenCoSoSnapshot: string | null;

  @Column({ type: 'int', name: 'session_number' })
  sessionNumber: number;

  @Column({ type: 'datetime', name: 'start_time' })
  startTime: Date;

  @Column({ type: 'datetime', nullable: true, name: 'end_time' })
  endTime: Date | null;

  @Column({
    type: 'enum',
    enum: SessionStatus,
    default: SessionStatus.OPEN,
  })
  status: SessionStatus;

  @Column({ type: 'decimal', precision: 10, scale: 8, name: 'session_lat' })
  sessionLat: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, name: 'session_long' })
  sessionLong: number;

  @Column({ type: 'int', default: 30, name: 'allowed_radius' })
  allowedRadius: number;

  @Column({ type: 'int', default: 15, name: 'late_threshold_minutes' })
  lateThresholdMinutes: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @OneToMany(() => AttendanceRecord, (record) => record.session)
  records: AttendanceRecord[];
}
