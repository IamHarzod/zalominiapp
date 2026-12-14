import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Classroom } from './classroom.entity';
import { User } from './user.entity';
import { CoSoDayHoc } from './co-so-day-hoc.entity';
import { AttendanceSession } from './attendance-session.entity';

export enum PhamViHocBu {
  CA_LOP = 'CA_LOP',
  CA_NHAN = 'CA_NHAN',
}

export enum TrangThaiHocBu {
  DA_LEN_LICH = 'DA_LEN_LICH',
  DANG_MO = 'DANG_MO',
  HOAN_THANH = 'HOAN_THANH',
  DA_HUY = 'DA_HUY',
}

@Entity('buoi_hoc_bu')
export class BuoiHocBu {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, name: 'lop_hoc_id' })
  lopHocId: string;

  @ManyToOne(() => Classroom, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lop_hoc_id' })
  lopHoc: Classroom;

  @Column({ type: 'varchar', length: 36, name: 'giang_vien_id' })
  giangVienId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'giang_vien_id' })
  giangVien: User;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'co_so_id' })
  coSoId: string | null;

  @ManyToOne(() => CoSoDayHoc, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'co_so_id' })
  coSoDayHoc: CoSoDayHoc | null;

  @Column({
    type: 'enum',
    enum: PhamViHocBu,
    default: PhamViHocBu.CA_LOP,
    name: 'pham_vi',
  })
  phamVi: PhamViHocBu;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'sinh_vien_id' })
  sinhVienId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sinh_vien_id' })
  sinhVien: User | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'ma_sinh_vien' })
  maSinhVien: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'phien_goc_id' })
  phienGocId: string | null;

  @ManyToOne(() => AttendanceSession, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'phien_goc_id' })
  phienGoc: AttendanceSession | null;

  @Column({ type: 'date', name: 'ngay_hoc_bu' })
  ngayHocBu: string;

  @Column({ type: 'time', name: 'gio_bat_dau' })
  gioBatDau: string;

  @Column({ type: 'time', name: 'gio_ket_thuc' })
  gioKetThuc: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'ma_phong' })
  maPhong: string | null;

  @Column({ type: 'text', nullable: true, name: 'ly_do' })
  lyDo: string | null;

  @Column({
    type: 'enum',
    enum: TrangThaiHocBu,
    default: TrangThaiHocBu.DA_LEN_LICH,
    name: 'trang_thai',
  })
  trangThai: TrangThaiHocBu;

  @CreateDateColumn({ name: 'ngay_tao' })
  ngayTao: Date;

  @UpdateDateColumn({ name: 'ngay_cap_nhat' })
  ngayCapNhat: Date;
}
