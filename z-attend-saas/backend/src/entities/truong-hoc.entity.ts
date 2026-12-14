import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { KhoaBoMon } from './khoa-bo-mon.entity';
import { CoSoDayHoc } from './co-so-day-hoc.entity';

@Entity('truong_hoc')
export class TruongHoc {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true, name: 'ma_truong' })
  maTruong: string;

  @Column({ type: 'varchar', length: 200, name: 'ten_truong' })
  tenTruong: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'ten_viet_tat' })
  tenVietTat: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true, name: 'dia_chi' })
  diaChi: string | null;

  @Column({ type: 'boolean', default: true, name: 'dang_hoat_dong' })
  dangHoatDong: boolean;

  @CreateDateColumn({ name: 'ngay_tao' })
  ngayTao: Date;

  @UpdateDateColumn({ name: 'ngay_cap_nhat' })
  ngayCapNhat: Date;

  @OneToMany(() => KhoaBoMon, (khoa) => khoa.truongHoc)
  danhSachKhoa: KhoaBoMon[];

  @OneToMany(() => CoSoDayHoc, (coSo) => coSo.truongHoc)
  danhSachCoSo: CoSoDayHoc[];
}
