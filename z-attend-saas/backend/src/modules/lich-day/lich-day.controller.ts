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
import { LichDayService } from './lich-day.service';
import { TaoLichDayDto } from './dto/tao-lich-day.dto';
import { CapNhatLichDayDto } from './dto/cap-nhat-lich-day.dto';
import { DieuChinhTrongNgayDto } from './dto/dieu-chinh-trong-ngay.dto';

@Controller('api/v1/lich-day')
@UseGuards(JwtAuthGuard, PhanQuyenGuard)
@VaiTro(UserRole.LECTURER, UserRole.ADMIN)
export class LichDayController {
  constructor(private readonly lichDayService: LichDayService) {}

  @Get()
  async layDanhSach(
    @CurrentUser('id') giangVienId: string,
    @Query('lopHocId') lopHocId?: string,
    @Query('thuTrongTuan') thuTrongTuan?: string,
  ) {
    const data = await this.lichDayService.layDanhSach(giangVienId, {
      lopHocId,
      thuTrongTuan: thuTrongTuan ? Number(thuTrongTuan) : undefined,
    });
    return { statusCode: HttpStatus.OK, data };
  }

  @Get('hom-nay')
  async layLichHomNay(@CurrentUser('id') giangVienId: string) {
    const data = await this.lichDayService.layLichHomNay(giangVienId);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async taoMoi(
    @CurrentUser('id') giangVienId: string,
    @Body() dto: TaoLichDayDto,
  ) {
    const data = await this.lichDayService.taoMoi(giangVienId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Patch(':id')
  async capNhat(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
    @Body() dto: CapNhatLichDayDto,
  ) {
    const data = await this.lichDayService.capNhat(giangVienId, id, dto);
    return { statusCode: HttpStatus.OK, data };
  }

  @Patch(':id/dieu-chinh-trong-ngay')
  async dieuChinhTrongNgay(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
    @Body() dto: DieuChinhTrongNgayDto,
  ) {
    const data = await this.lichDayService.dieuChinhTrongNgay(
      giangVienId,
      id,
      dto,
    );
    return { statusCode: HttpStatus.OK, data };
  }

  @Delete(':id/dieu-chinh-trong-ngay')
  async khoiPhucGioGocTrongNgay(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.lichDayService.khoiPhucGioGocTrongNgay(
      giangVienId,
      id,
    );
    return { statusCode: HttpStatus.OK, data };
  }

  @Delete(':id')
  async xoa(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.lichDayService.xoa(giangVienId, id);
    return { statusCode: HttpStatus.OK, data };
  }
}
