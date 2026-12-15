import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Classroom } from './classroom.entity';
import { User } from './user.entity';
import { HoSoSinhVien } from './ho-so-sinh-vien.entity';

export enum EnrollmentStatus {
  ENROLLED = 'ENROLLED',
  DROPPED = 'DROPPED',
}

export enum RiskLevel {
  SAFE = 'SAFE',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}

@Entity('class_enrollments')
@Unique(['classId', 'studentCode'])
export class ClassEnrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_class_enrollments_class_id')
  @Column({ type: 'varchar', length: 36, name: 'class_id' })
  classId: string;

  @ManyToOne(() => Classroom, (classroom) => classroom.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id' })
  classroom: Classroom;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'student_id' })
  studentId: string | null;

  @ManyToOne(() => User, (user) => user.enrollments, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'student_id' })
  student: User | null;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'ho_so_sinh_vien_id' })
  hoSoSinhVienId: string | null;

  @ManyToOne(() => HoSoSinhVien, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ho_so_sinh_vien_id' })
  hoSoSinhVien: HoSoSinhVien | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'student_code' })
  studentCode: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true, name: 'full_name' })
  fullName: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true, name: 'phone_number' })
  phoneNumber: string | null;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.ENROLLED,
  })
  status: EnrollmentStatus;

  @Column({ type: 'int', default: 0, name: 'ai_risk_score' })
  aiRiskScore: number;

  @Column({
    type: 'enum',
    enum: RiskLevel,
    default: RiskLevel.SAFE,
    name: 'ai_risk_level',
  })
  aiRiskLevel: RiskLevel;

  @Column({ type: 'text', nullable: true, name: 'ai_risk_reason' })
  aiRiskReason: string | null;

  @Column({ type: 'text', nullable: true, name: 'ai_drafted_message' })
  aiDraftedMessage: string | null;

  @CreateDateColumn({ name: 'enrolled_at' })
  enrolledAt: Date;
}
