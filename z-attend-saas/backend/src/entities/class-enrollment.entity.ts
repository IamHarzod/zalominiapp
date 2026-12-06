import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Classroom } from './classroom.entity';
import { User } from './user.entity';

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
@Unique(['classId', 'studentId'])
export class ClassEnrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, name: 'class_id' })
  classId: string;

  @ManyToOne(() => Classroom, (classroom) => classroom.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id' })
  classroom: Classroom;

  @Column({ type: 'varchar', length: 36, name: 'student_id' })
  studentId: string;

  @ManyToOne(() => User, (user) => user.enrollments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student: User;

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
