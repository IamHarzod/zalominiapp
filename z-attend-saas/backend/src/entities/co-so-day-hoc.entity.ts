import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { TruongHoc } from './truong-hoc.entity';

@Entity('co_so_day_hoc')
export class CoSoDayHoc {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'truong_hoc_id' })
  truongHocId: string | null;

  @ManyToOne(() => TruongHoc, (truong) => truong.danhSachCoSo, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'truong_hoc_id' })
  truongHoc: TruongHoc | null;

  @Column({ type: 'varchar', length: 36, name: 'giang_vien_id' })
  giangVienId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'giang_vien_id' })
  giangVien: User;

  @Column({ type: 'varchar', length: 200, name: 'ten_co_so' })
  tenCoSo: string;

  @Column({ type: 'varchar', length: 300, nullable: true, name: 'dia_chi' })
  diaChi: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 8, name: 'vi_do' })
  viDo: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, name: 'kinh_do' })
  kinhDo: number;

  @Column({ type: 'int', default: 50, name: 'ban_kinh_mac_dinh' })
  banKinhMacDinh: number;

  @CreateDateColumn({ name: 'ngay_tao' })
  ngayTao: Date;

  @UpdateDateColumn({ name: 'ngay_cap_nhat' })
  ngayCapNhat: Date;

  @DeleteDateColumn({ name: 'ngay_xoa', nullable: true })
  ngayXoa: Date | null;
}
