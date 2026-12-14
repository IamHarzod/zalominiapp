import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { TruongHoc } from './truong-hoc.entity';

@Entity('khoa_bo_mon')
@Unique(['truongHocId', 'maKhoa'])
export class KhoaBoMon {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, name: 'truong_hoc_id' })
  truongHocId: string;

  @ManyToOne(() => TruongHoc, (truong) => truong.danhSachKhoa, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'truong_hoc_id' })
  truongHoc: TruongHoc;

  @Column({ type: 'varchar', length: 30, name: 'ma_khoa' })
  maKhoa: string;

  @Column({ type: 'varchar', length: 200, name: 'ten_khoa' })
  tenKhoa: string;

  @Column({ type: 'boolean', default: true, name: 'dang_hoat_dong' })
  dangHoatDong: boolean;

  @CreateDateColumn({ name: 'ngay_tao' })
  ngayTao: Date;

  @UpdateDateColumn({ name: 'ngay_cap_nhat' })
  ngayCapNhat: Date;
}
