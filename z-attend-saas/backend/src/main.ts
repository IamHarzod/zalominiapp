import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Tăng giới hạn payload lên 10MB để nhận ảnh giấy khám bệnh Base64 từ điện thoại
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  // Cho phép CORS cho Zalo Mini App (iOS WKWebView bắt buộc origin: true thay vì '*' khi có credentials: true)
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders:
      'Content-Type, Accept, Authorization, X-Requested-With, ngrok-skip-browser-warning',
    credentials: true,
  });

  // Tự động kiểm tra dữ liệu đầu vào (DTO Validation)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  console.log(`🚀 Z-Attend Backend Server is running on: http://localhost:${port}`);
}

void bootstrap();
