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
import { User } from './user.entity';
import { TruongHoc } from './truong-hoc.entity';
import { KhoaBoMon } from './khoa-bo-mon.entity';

/**
 * Hồ sơ học tập của sinh viên (1 tài khoản Zalo -> N hồ sơ để hỗ trợ Song bằng / Văn bằng 2).
 * Ràng buộc duy nhất UNIQUE(truong_hoc_id, ma_sinh_vien) đảm bảo không trùng MSSV trong cùng một trường.
 */
@Entity('ho_so_sinh_vien')
@Unique(['truongHocId', 'maSinhVien'])
export class HoSoSinhVien {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36, name: 'nguoi_dung_id' })
  nguoiDungId: string;

  @ManyToOne(() => User, (user) => user.danhSachHoSoSinhVien, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'nguoi_dung_id' })
  nguoiDung: User;

  @Column({ type: 'varchar', length: 36, name: 'truong_hoc_id' })
  truongHocId: string;

  @ManyToOne(() => TruongHoc, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'truong_hoc_id' })
  truongHoc: TruongHoc;

  @Column({ type: 'varchar', length: 36, nullable: true, name: 'khoa_bo_mon_id' })
  khoaBoMonId: string | null;

  @ManyToOne(() => KhoaBoMon, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'khoa_bo_mon_id' })
  khoaBoMon: KhoaBoMon | null;

  @Column({ type: 'varchar', length: 50, name: 'ma_sinh_vien' })
  maSinhVien: string;

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'lop_hanh_chinh' })
  lopHanhChinh: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'khoa_hoc' })
  khoaHoc: string | null;

  @Column({ type: 'boolean', default: true, name: 'la_mac_dinh' })
  laMacDinh: boolean;

  @CreateDateColumn({ name: 'ngay_tao' })
  ngayTao: Date;

  @UpdateDateColumn({ name: 'ngay_cap_nhat' })
  ngayCapNhat: Date;
}
