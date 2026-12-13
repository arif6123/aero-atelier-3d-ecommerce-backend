import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

class ToggleWishlistDto {
  @ApiProperty({ example: 'session-abc123' })
  @IsString()
  sessionId!: string;

  @ApiProperty({ example: '06' })
  @IsString()
  productNum!: string;
}

@ApiTags('Wishlist')
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getBySession(@Query('sessionId') sessionId?: string) {
    if (!sessionId) return { items: [] };
    const rows = await this.prisma.wishlistItem.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    });
    return { items: rows.map((r) => r.productNum) };
  }

  @Post('toggle')
  async toggle(@Body() dto: ToggleWishlistDto) {
    const product = await this.prisma.product.findUnique({
      where: { num: dto.productNum },
    });
    if (!product) {
      throw new BadRequestException(`Product #${dto.productNum} not found`);
    }

    const existing = await this.prisma.wishlistItem.findUnique({
      where: {
        sessionId_productId: {
          sessionId: dto.sessionId,
          productId: product.id,
        },
      },
    });

    let saved: boolean;
    if (existing) {
      await this.prisma.wishlistItem.delete({ where: { id: existing.id } });
      saved = false;
    } else {
      await this.prisma.wishlistItem.create({
        data: {
          sessionId: dto.sessionId,
          productId: product.id,
          productNum: product.num,
        },
      });
      saved = true;
    }

    const rows = await this.prisma.wishlistItem.findMany({
      where: { sessionId: dto.sessionId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      saved,
      productNum: product.num,
      items: rows.map((r) => r.productNum),
    };
  }
}
