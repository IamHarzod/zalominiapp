import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../../entities';
import { KHOA_VAI_TRO } from '../decorators/vai-tro.decorator';

@Injectable()
export class PhanQuyenGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const danhSachVaiTro = this.reflector.getAllAndOverride<UserRole[]>(
      KHOA_VAI_TRO,
      [context.getHandler(), context.getClass()],
    );

    if (!danhSachVaiTro || danhSachVaiTro.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const nguoiDung = request.user;

    if (!nguoiDung || !danhSachVaiTro.includes(nguoiDung.role)) {
      throw new ForbiddenException(
        'Bạn không có quyền thực hiện chức năng này.',
      );
    }

    return true;
  }
}
