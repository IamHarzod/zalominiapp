import 'multer';
import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { LeaveRequestsService } from './leave-requests.service';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';
import { CurrentUser } from '../xac-thuc/decorators/current-user.decorator';
import { LeaveStatus, User } from '../../entities';

@Controller('api/v1/leave-requests')
@UseGuards(JwtAuthGuard)
export class LeaveRequestsController {
  constructor(private readonly leaveRequestsService: LeaveRequestsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @CurrentUser() student: User,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateLeaveRequestDto,
  ) {
    const data = await this.leaveRequestsService.createLeaveRequest(student, dto, file);
    return { statusCode: HttpStatus.CREATED, data };
  }

  @Get()
  async findAll(
    @CurrentUser() user: User,
    @Query('classId') classId?: string,
  ) {
    const data = await this.leaveRequestsService.findAll(user, classId);
    return { statusCode: HttpStatus.OK, data };
  }

  @Patch(':id/review')
  async review(
    @CurrentUser() lecturer: User,
    @Param('id') id: string,
    @Body('status') status: LeaveStatus.APPROVED | LeaveStatus.REJECTED,
  ) {
    const data = await this.leaveRequestsService.reviewLeaveRequest(
      lecturer,
      id,
      status,
    );
    return { statusCode: HttpStatus.OK, data };
  }
}
