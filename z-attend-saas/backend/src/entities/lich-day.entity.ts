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
import { CoSoDayHoc } from './co-so-day-hoc.entity';

@Entity('lich_day')
export class LichDay {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, name: 'lop_hoc_id' })
  lopHocId: string;

  @ManyToOne(() => Classroom, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lop_hoc_id' })
  lopHoc: Classroom;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'co_so_id' })
  coSoId: string | null;

  @ManyToOne(() => CoSoDayHoc, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'co_so_id' })
  coSoDayHoc: CoSoDayHoc | null;

  // Quy ước Việt Nam: 2 = Thứ 2, ..., 7 = Thứ 7, 8 = Chủ Nhật
  @Column({ type: 'tinyint', name: 'thu_trong_tuan' })
  thuTrongTuan: number;

  @Column({ type: 'time', name: 'gio_bat_dau' })
  gioBatDau: string;

  @Column({ type: 'time', name: 'gio_ket_thuc' })
  gioKetThuc: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'ma_phong' })
  maPhong: string | null;

  // Điều chỉnh giờ tạm thời chỉ áp dụng trong ngày (không làm thay đổi lịch cố định các tuần sau)
  @Column({ type: 'date', nullable: true, name: 'ngay_dieu_chinh' })
  ngayDieuChinh: string | null;

  @Column({ type: 'time', nullable: true, name: 'gio_bat_dau_tam' })
  gioBatDauTam: string | null;

  @Column({ type: 'time', nullable: true, name: 'gio_ket_thuc_tam' })
  gioKetThucTam: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'ma_phong_tam' })
  maPhongTam: string | null;

  @Column({ type: 'date', nullable: true, name: 'hieu_luc_tu' })
  hieuLucTu: string | null;

  @Column({ type: 'date', nullable: true, name: 'hieu_luc_den' })
  hieuLucDen: string | null;

  @Column({ type: 'boolean', default: true, name: 'dang_hoat_dong' })
  dangHoatDong: boolean;

  @CreateDateColumn({ name: 'ngay_tao' })
  ngayTao: Date;

  @UpdateDateColumn({ name: 'ngay_cap_nhat' })
  ngayCapNhat: Date;
}
