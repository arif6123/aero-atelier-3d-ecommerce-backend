import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';

export function configureApp(app: NestExpressApplication) {

  const uploadsRoot = process.env.VERCEL
    ? path.join('/tmp', 'uploads')
    : path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(path.join(uploadsRoot, 'images'), { recursive: true });
  fs.mkdirSync(path.join(uploadsRoot, 'models'), { recursive: true });

  app.useStaticAssets(uploadsRoot, {
    prefix: '/uploads/',
    setHeaders: (res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });

  const configuredOrigins = (
    process.env.CORS_ORIGIN ||
    'http://localhost:3000,http://127.0.0.1:3000,https://aero-atelier-client.vercel.app'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (
        configuredOrigins.includes('*') ||
        configuredOrigins.includes(origin) ||
        /^https:\/\/aero-atelier-client(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin)
      ) {
        return cb(null, true);
      }
      return cb(new Error(`Origin ${origin} not allowed by CORS`), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('AERO ATELIER API')
    .setDescription('Footwear catalog, color themes, inventory/sizes, promos, orders, wishlist, file uploads, and JWT admin management.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  console.log(`AERO ATELIER API running on http://localhost:${port}/api`);
  console.log(`Swagger docs available at http://localhost:${port}/api/docs`);
}

if (!process.env.VERCEL) {
  bootstrap();
}
