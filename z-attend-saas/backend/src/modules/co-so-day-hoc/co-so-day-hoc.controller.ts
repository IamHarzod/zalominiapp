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
import { CoSoDayHocService } from './co-so-day-hoc.service';
import { TaoCoSoDto } from './dto/tao-co-so.dto';
import { CapNhatCoSoDto } from './dto/cap-nhat-co-so.dto';

@Controller('api/v1/co-so-day-hoc')
@UseGuards(JwtAuthGuard, PhanQuyenGuard)
@VaiTro(UserRole.LECTURER, UserRole.ADMIN)
export class CoSoDayHocController {
  constructor(private readonly coSoService: CoSoDayHocService) {}

  @Get()
  async layDanhSach(
    @CurrentUser('id') giangVienId: string,
    @Query('baoGomDaXoa') baoGomDaXoa?: string,
  ) {
    const data = await this.coSoService.layDanhSach(
      giangVienId,
      baoGomDaXoa === 'true',
    );
    return { statusCode: HttpStatus.OK, data };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async taoMoi(
    @CurrentUser('id') giangVienId: string,
    @Body() dto: TaoCoSoDto,
  ) {
    const data = await this.coSoService.taoMoi(giangVienId, dto);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Patch(':id')
  async capNhat(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
    @Body() dto: CapNhatCoSoDto,
  ) {
    const data = await this.coSoService.capNhat(giangVienId, id, dto);
    return { statusCode: HttpStatus.OK, data };
  }

  @Delete(':id')
  async xoaMem(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.coSoService.xoaMem(giangVienId, id);
    return { statusCode: HttpStatus.OK, data };
  }

  @Patch(':id/khoi-phuc')
  async khoiPhuc(
    @CurrentUser('id') giangVienId: string,
    @Param('id') id: string,
  ) {
    const data = await this.coSoService.khoiPhuc(giangVienId, id);
    return { statusCode: HttpStatus.OK, data };
  }
}
