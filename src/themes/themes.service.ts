import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateThemeDto, UpdateThemeDto } from './theme.dto';

@Injectable()
export class ThemesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.theme.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  async findOne(name: string) {
    const theme = await this.prisma.theme.findUnique({ where: { name } });
    if (!theme) throw new NotFoundException(`Theme "${name}" not found`);
    return theme;
  }

  async create(dto: CreateThemeDto) {
    const exists = await this.prisma.theme.findUnique({ where: { name: dto.name } });
    if (exists) throw new ConflictException(`Theme "${dto.name}" already exists`);
    return this.prisma.theme.create({ data: { ...dto, dark: Boolean(dto.dark) } });
  }

  async update(name: string, dto: UpdateThemeDto) {
    await this.findOne(name);
    return this.prisma.theme.update({
      where: { name },
      data: dto,
    });
  }

  async remove(name: string) {
    const theme = await this.prisma.theme.findUnique({
      where: { name },
      include: { _count: { select: { products: true } } },
    });
    if (!theme) throw new NotFoundException(`Theme "${name}" not found`);
    if (theme._count.products > 0) {
      throw new ConflictException(
        `Cannot delete theme "${name}" because ${theme._count.products} product(s) use it`,
      );
    }
    return this.prisma.theme.delete({ where: { name } });
  }
}
