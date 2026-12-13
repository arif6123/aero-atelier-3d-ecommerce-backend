import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Sizes')
@Controller('sizes')
export class SizesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll() {
    const sizes = await this.prisma.size.findMany({ orderBy: { sortOrder: 'asc' } });
    return sizes.map((s) => ({
      id: s.id,
      us: s.us,
      eu: s.eu,
      cm: s.cm,
      stock: s.defaultStock,
      sortOrder: s.sortOrder,
    }));
  }
}
