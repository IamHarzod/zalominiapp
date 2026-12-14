import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../../entities';

export const KHOA_VAI_TRO = 'danh_sach_vai_tro';

export const VaiTro = (...danhSachVaiTro: UserRole[]) =>
  SetMetadata(KHOA_VAI_TRO, danhSachVaiTro);
