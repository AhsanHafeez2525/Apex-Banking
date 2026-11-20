import * as fs from 'fs';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

// Auto-load .env if available
try {
  if (typeof (process as any).loadEnvFile === 'function') {
    const candidates = ['.env', 'apps/api/.env', '../apps/api/.env', '../../.env'];
    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        (process as any).loadEnvFile(cand);
        break;
      }
    }
  }
} catch {}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Enable CORS for Expo Mobile app & Web frontends
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Enable global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  // Swagger Documentation Setup
  const config = new DocumentBuilder()
    .setTitle('Pakistani Digital Banking API — MVP Phase 1')
    .setDescription(
      'Complete APIs for Onboarding & Authentication:\n' +
      '• 1. Onboarding OTP with Twilio WhatsApp Sandbox & Dev Console Simulator\n' +
      '• 2. KYC with Free Tesseract.js CNIC OCR & Mock NADRA Verisys Service\n' +
      '• 3. Device Binding & Attestation\n' +
      '• 4. Banking Security PIN Setup, Login (Mobile/CNIC + PIN), Token Refresh & Profile'
    )
    .setVersion('1.0.0')
    .addTag('1. Onboarding OTP', 'Pakistani mobile number validation, 6-digit OTP issue & verify')
    .addTag('2. KYC & NADRA Verification', 'CNIC OCR extraction & authentic NADRA Verisys simulation')
    .addTag('3. Device Binding & Attestation', 'Hardware keystore registration and PIN challenge')
    .addTag('4. Authentication & Login', 'PIN enforcement, Customer Login, Token Rotation, Profile')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Banking API — Swagger Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`🚀 Banking API server is running on: http://localhost:${port}`);
  logger.log(`📖 Swagger API Documentation is live at: http://localhost:${port}/docs`);
}

await bootstrap();
