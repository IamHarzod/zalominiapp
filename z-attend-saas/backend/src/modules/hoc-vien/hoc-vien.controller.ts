import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UserRole } from '../../entities';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { PhanQuyenGuard } from '../xac-thuc/guards/phan-quyen.guard';
import { VaiTro } from '../xac-thuc/decorators/vai-tro.decorator';
import { CurrentUser } from '../xac-thuc/decorators/current-user.decorator';
import { HocVienService } from './hoc-vien.service';
import { ThemGhiDanhDto } from './dto/them-ghi-danh.dto';
import { CapNhatGhiDanhDto } from './dto/cap-nhat-ghi-danh.dto';

@Controller('api/v1/hoc-vien')
@UseGuards(JwtAuthGuard, PhanQuyenGuard)
@VaiTro(UserRole.LECTURER, UserRole.ADMIN)
export class HocVienController {
  constructor(private readonly hocVienService: HocVienService) {}

  @Get()
  async layDanhSach(
    @CurrentUser('id') giangVienId: string,
    @Query('lopHocId') lopHocId?: string,
    @Query('daLienKet') daLienKet?: string,
    @Query('tuKhoa') tuKhoa?: string,
  ) {
    const data = await this.hocVienService.layDanhSachHocVien(giangVienId, {
      lopHocId,
      daLienKet,
      tuKhoa,
    });
    return { statusCode: HttpStatus.OK, data };
  }

  @Post('ghi-danh')
  @HttpCode(HttpStatus.CREATED)
  async themGhiDanh(
    @CurrentUser('id') giangVienId: string,
    @Body() dto: ThemGhiDanhDto,
  ) {
    const data = await this.hocVienService.themGhiDanh(giangVienId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Patch('ghi-danh/:id')
  async capNhatGhiDanh(
    @CurrentUser('id') giangVienId: string,
    @Param('id') ghiDanhId: string,
    @Body() dto: CapNhatGhiDanhDto,
  ) {
    const data = await this.hocVienService.capNhatGhiDanh(
      giangVienId,
      ghiDanhId,
      dto,
    );
    return { statusCode: HttpStatus.OK, data };
  }

  @Delete('ghi-danh/:id')
  async xoaGhiDanh(
    @CurrentUser('id') giangVienId: string,
    @Param('id') ghiDanhId: string,
  ) {
    const data = await this.hocVienService.xoaGhiDanh(giangVienId, ghiDanhId);
    return { statusCode: HttpStatus.OK, data };
  }
}
