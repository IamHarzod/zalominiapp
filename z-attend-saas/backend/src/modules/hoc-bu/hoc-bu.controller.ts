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
import { PhamViHocBu, TrangThaiHocBu, UserRole } from '../../entities';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { PhanQuyenGuard } from '../xac-thuc/guards/phan-quyen.guard';
import { VaiTro } from '../xac-thuc/decorators/vai-tro.decorator';
import { CurrentUser } from '../xac-thuc/decorators/current-user.decorator';
import { HocBuService } from './hoc-bu.service';
import { TaoBuoiHocBuDto } from './dto/tao-buoi-hoc-bu.dto';
import { CapNhatBuoiHocBuDto } from './dto/cap-nhat-buoi-hoc-bu.dto';

@Controller('api/v1/hoc-bu')
@UseGuards(JwtAuthGuard, PhanQuyenGuard)
@VaiTro(UserRole.LECTURER, UserRole.ADMIN)
export class HocBuController {
  constructor(private readonly hocBuService: HocBuService) {}

  @Get()
  async layDanhSach(
    @CurrentUser('id') giangVienId: string,
    @Query('lopHocId') lopHocId?: string,
    @Query('phamVi') phamVi?: PhamViHocBu,
    @Query('trangThai') trangThai?: TrangThaiHocBu,
  ) {
    const data = await this.hocBuService.layDanhSach(giangVienId, {
      lopHocId,
      phamVi,
      trangThai,
    });
    return { statusCode: HttpStatus.OK, data };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async taoMoi(
    @CurrentUser('id') giangVienId: string,
    @Body() dto: TaoBuoiHocBuDto,
  ) {
    const data = await this.hocBuService.taoMoi(giangVienId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Patch(':id')
  async capNhat(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
    @Body() dto: CapNhatBuoiHocBuDto,
  ) {
    const data = await this.hocBuService.capNhat(giangVienId, id, dto);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post(':id/mo-diem-danh')
  @HttpCode(HttpStatus.OK)
  async moDiemDanh(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.hocBuService.moDiemDanh(giangVienId, id);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post(':id/hoan-thanh')
  @HttpCode(HttpStatus.OK)
  async hoanThanh(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.hocBuService.hoanThanh(giangVienId, id);
    return { statusCode: HttpStatus.OK, data };
  }

  @Delete(':id')
  async huy(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.hocBuService.huy(giangVienId, id);
    return { statusCode: HttpStatus.OK, data };
  }
}
