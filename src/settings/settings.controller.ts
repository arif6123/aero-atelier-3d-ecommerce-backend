import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

export const HERO_LAYOUTS = ['editorial', 'minimal', 'spatial'] as const;
export type HeroLayout = (typeof HERO_LAYOUTS)[number];

class UpdateSettingsDto {
  @ApiProperty({ enum: HERO_LAYOUTS, example: 'minimal' })
  @IsIn(HERO_LAYOUTS)
  heroLayout!: HeroLayout;
}

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getSettings() {
    const rec = await this.prisma.storeSetting.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default', heroLayout: 'editorial' },
    });
    return {
      heroLayout: rec.heroLayout as HeroLayout,
      updatedAt: rec.updatedAt,
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch()
  async updateSettings(@Body() dto: UpdateSettingsDto) {
    const rec = await this.prisma.storeSetting.upsert({
      where: { id: 'default' },
      update: { heroLayout: dto.heroLayout },
      create: { id: 'default', heroLayout: dto.heroLayout },
    });
    return {
      heroLayout: rec.heroLayout as HeroLayout,
      updatedAt: rec.updatedAt,
    };
  }
}
