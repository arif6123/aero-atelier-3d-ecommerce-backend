import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import * as path from 'path';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Tripo3dService } from './tripo3d.service';

const UPLOADS_ROOT = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(process.cwd(), 'uploads');

function makeFilename(originalName: string) {
  const ext = path.extname(originalName).toLowerCase();
  const base = path
    .basename(originalName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${Date.now()}-${base || 'asset'}${ext}`;
}

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly tripo3d: Tripo3dService) {}

  @Post('image')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: path.join(UPLOADS_ROOT, 'images'),
        filename: (_req, file, cb) => cb(null, makeFilename(file.originalname)),
      }),
      limits: { fileSize: 15 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (['.png', '.jpg', '.jpeg', '.webp', '.avif'].includes(ext)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only PNG, JPG, WEBP, and AVIF images are allowed'), false);
        }
      },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No image file provided');
    return {
      url: `/uploads/images/${file.filename}`,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
    };
  }

  @Post('model')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: path.join(UPLOADS_ROOT, 'models'),
        filename: (_req, file, cb) => cb(null, makeFilename(file.originalname)),
      }),
      limits: { fileSize: 80 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (['.glb', '.gltf'].includes(ext)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only .glb and .gltf 3D model files are allowed'), false);
        }
      },
    }),
  )
  uploadModel(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No 3D model file provided');
    return {
      url: `/uploads/models/${file.filename}`,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
    };
  }

  @Post('generate-3d')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['imageUrl'],
      properties: {
        imageUrl: { type: 'string', example: '/uploads/images/shoe.png' },
        name: { type: 'string', example: 'Aero Stratus' },
      },
    },
  })
  startGenerate3D(@Body() body: { imageUrl?: string; name?: string }) {
    if (!body?.imageUrl) {
      throw new BadRequestException('imageUrl is required');
    }
    return this.tripo3d.startImageTo3D(body.imageUrl, body.name);
  }

  @Get('generate-3d/:taskId')
  pollGenerate3D(@Param('taskId') taskId: string, @Query('name') name?: string) {
    return this.tripo3d.pollImageTo3D(taskId, name);
  }
}
