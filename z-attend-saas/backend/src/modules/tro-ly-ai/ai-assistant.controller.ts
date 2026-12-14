import { Controller, Post, Param, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AiAssistantService } from './ai-assistant.service';
import { JwtAuthGuard } from '../xac-thuc/guards/jwt-auth.guard';

@Controller('api/v1/ai')
@UseGuards(JwtAuthGuard)
export class AiAssistantController {
  constructor(private readonly aiAssistantService: AiAssistantService) {}

  @Post('evaluate-class-risk/:classId')
  @HttpCode(HttpStatus.OK)
  async evaluateClassRisk(@Param('classId') classId: string) {
    const data = await this.aiAssistantService.evaluateClassRisk(classId);
    return {
      statusCode: HttpStatus.OK,
      data,
    };
  }
}
