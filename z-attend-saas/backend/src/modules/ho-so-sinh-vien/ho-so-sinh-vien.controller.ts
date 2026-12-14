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
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { CurrentUser } from '../xac-thuc/decorators/current-user.decorator';
import { HoSoSinhVienService } from './ho-so-sinh-vien.service';
import { TaoHoSoSinhVienDto } from './dto/tao-ho-so-sinh-vien.dto';

@Controller('api/v1/ho-so-sinh-vien')
@UseGuards(JwtAuthGuard)
export class HoSoSinhVienController {
  constructor(private readonly hoSoService: HoSoSinhVienService) {}

  @Get()
  async layDanhSach(@CurrentUser('id') nguoiDungId: string) {
    const data = await this.hoSoService.layDanhSachCuaToi(nguoiDungId);
    return { statusCode: HttpStatus.OK, data };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async taoHoSoMoi(
    @CurrentUser('id') nguoiDungId: string,
    @Body() dto: TaoHoSoSinhVienDto,
  ) {
    const data = await this.hoSoService.taoHoSoMoi(nguoiDungId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Post(':id/kich-hoat')
  @HttpCode(HttpStatus.OK)
  async kichHoat(
    @CurrentUser('id') nguoiDungId: string,
    @Param('id') hoSoId: string,
  ) {
    const data = await this.hoSoService.kichHoatHoSo(nguoiDungId, hoSoId);
    return { statusCode: HttpStatus.OK, data };
  }
}
