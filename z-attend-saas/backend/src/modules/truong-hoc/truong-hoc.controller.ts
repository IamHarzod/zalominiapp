import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '../../entities';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { PhanQuyenGuard } from '../xac-thuc/guards/phan-quyen.guard';
import { VaiTro } from '../xac-thuc/decorators/vai-tro.decorator';
import { TruongHocService } from './truong-hoc.service';
import { TaoTruongHocDto } from './dto/tao-truong-hoc.dto';
import { TaoKhoaBoMonDto } from './dto/tao-khoa-bo-mon.dto';
import { ImportTruongKhoaDto } from './dto/import-truong-khoa.dto';

@Controller('api/v1/truong-hoc')
export class TruongHocController {
  constructor(private readonly truongHocService: TruongHocService) {}

  /** Công khai cho cả Onboarding Sinh viên và Trang cá nhân Giảng viên */
  @Get()
  async layDanhSachTruong() {
    const data = await this.truongHocService.layDanhSachTruong();
    return { statusCode: HttpStatus.OK, data };
  }

  @Get(':id/khoa-bo-mon')
  async layDanhSachKhoa(@Param('id') truongHocId: string) {
    const data = await this.truongHocService.layDanhSachKhoaTheoTruong(truongHocId);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post()
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async taoTruongHoc(@Body() dto: TaoTruongHocDto) {
    const data = await this.truongHocService.taoTruongHoc(dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Post('import-excel')
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  async importTruongVaKhoa(@Body() dto: ImportTruongKhoaDto) {
    const data = await this.truongHocService.importTruongVaKhoa(dto.danhSach);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post(':id/khoa-bo-mon')
  @UseGuards(JwtAuthGuard, PhanQuyenGuard)
  @VaiTro(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async taoKhoaBoMon(
    @Param('id') truongHocId: string,
    @Body() dto: TaoKhoaBoMonDto,
  ) {
    const data = await this.truongHocService.taoKhoaBoMon(truongHocId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }
}
