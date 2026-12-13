import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateInventoryDto, UpdateProductDto } from './product.dto';

export interface ProductQuery {
  gender?: string;
  cat?: string;
  colour?: string;
  size?: string;
  q?: string;
  includeInactive?: string;
}

function stockStatus(stock: number): string {
  if (stock <= 0) return 'OUT OF STOCK';
  if (stock <= 4) return `${stock} LEFT`;
  return 'IN STOCK';
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private formatProduct(p: any) {
    const sortedSizes = [...(p.sizes || [])].sort(
      (a, b) => (a.size?.sortOrder ?? 0) - (b.size?.sortOrder ?? 0),
    );
    const inventory = sortedSizes.map((ps) => ({
      sizeId: ps.sizeId,
      us: ps.size.us,
      eu: ps.size.eu,
      cm: ps.size.cm,
      stock: ps.stock,
      status: stockStatus(ps.stock),
    }));

    return {
      id: p.id,
      num: p.num,
      name: p.themeName,
      themeName: p.themeName,
      model: p.model,
      cat: p.cat,
      gender: p.gender,
      price: p.price,
      isNew: p.isNew,
      w: p.w,
      h: p.h,
      bbox: p.bbox,
      url: p.url,
      isLocal: p.isLocal,
      specs: p.specs,
      callouts: p.callouts,
      pins: p.pins,
      desc: p.desc,
      rating: p.rating,
      modelGlb: p.modelGlb ?? undefined,
      modelRotY: p.modelRotY ?? undefined,
      sortOrder: p.sortOrder,
      active: p.active,
      sizes: inventory.filter((i) => i.stock > 0).map((i) => i.us),
      inventory,
      totalStock: inventory.reduce((sum, i) => sum + i.stock, 0),
    };
  }

  async findAll(query: ProductQuery = {}) {
    const includeInactive = query.includeInactive === 'true' || query.includeInactive === '1';

    const products = await this.prisma.product.findMany({
      where: includeInactive ? {} : { active: true },
      orderBy: [{ sortOrder: 'asc' }, { num: 'asc' }],
      include: {
        sizes: { include: { size: true } },
      },
    });

    let formatted = products.map((p) => this.formatProduct(p));

    if (query.gender && query.gender !== 'all') {
      formatted = formatted.filter(
        (p) => p.gender === 'unisex' || p.gender === query.gender,
      );
    }
    if (query.cat && query.cat !== 'ALL') {
      formatted = formatted.filter((p) => p.cat === query.cat);
    }
    if (query.colour && query.colour !== 'ALL') {
      formatted = formatted.filter((p) => p.name === query.colour);
    }
    if (query.size && query.size !== 'all') {
      formatted = formatted.filter((p) => p.sizes.includes(query.size!));
    }
    if (query.q && query.q.trim()) {
      const q = query.q.trim().toLowerCase();
      formatted = formatted.filter((p) =>
        `${p.model} ${p.cat} ${p.name} ${p.num} ${(p.specs || []).join(' ')}`
          .toLowerCase()
          .includes(q),
      );
    }

    return formatted;
  }

  async findOne(idOrNum: string) {
    const product = await this.prisma.product.findFirst({
      where: { OR: [{ id: idOrNum }, { num: idOrNum }] },
      include: { sizes: { include: { size: true } } },
    });
    if (!product) throw new NotFoundException(`Product "${idOrNum}" not found`);
    return this.formatProduct(product);
  }

  async create(dto: CreateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { num: dto.num } });
    if (existing) throw new ConflictException(`Product number "${dto.num}" already exists`);

    const theme = await this.prisma.theme.findUnique({ where: { name: dto.themeName } });
    if (!theme) throw new BadRequestException(`Theme "${dto.themeName}" does not exist`);

    const count = await this.prisma.product.count();

    const created = await this.prisma.product.create({
      data: {
        num: dto.num,
        model: dto.model,
        themeName: dto.themeName,
        cat: dto.cat,
        gender: dto.gender,
        price: dto.price,
        isNew: dto.isNew ?? true,
        w: dto.w ?? 1024,
        h: dto.h ?? 768,
        bbox: dto.bbox ?? [0, 0, 1, 1],
        url: dto.url,
        isLocal: dto.isLocal ?? true,
        specs: dto.specs ?? [
          'Plushfoam sole',
          'CUSHION',
          'Breathable knit',
          'UPPER',
          'Recycled laces',
          'ECO',
        ],
        callouts: dto.callouts ?? [
          'ENGINEERED UPPER',
          'SCULPTED MIDSOLE',
          'HIGH-GRIP OUTSOLE',
        ],
        pins: (dto.pins ?? [
          [40, 42, 'tl'],
          [56, 68, 'tr'],
          [32, 80, 'bl'],
        ]) as any,
        desc: dto.desc,
        rating: dto.rating ?? '4.9 ★ · NEW DROP',
        modelGlb: dto.modelGlb ?? null,
        modelRotY: dto.modelRotY ?? null,
        sortOrder: dto.sortOrder ?? count + 1,
        active: dto.active ?? true,
      },
    });

    const sizeList = dto.sizes?.length ? dto.sizes : ['8', '8.5', '9', '9.5', '10', '10.5', '11'];
    const dbSizes = await this.prisma.size.findMany({ where: { us: { in: sizeList } } });

    if (dbSizes.length > 0) {
      await this.prisma.productSize.createMany({
        data: dbSizes.map((s) => ({
          productId: created.id,
          sizeId: s.id,
          stock: 10,
        })),
        skipDuplicates: true,
      });
    }

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { num: id }] },
    });
    if (!existing) throw new NotFoundException(`Product "${id}" not found`);

    if (dto.themeName) {
      const theme = await this.prisma.theme.findUnique({ where: { name: dto.themeName } });
      if (!theme) throw new BadRequestException(`Theme "${dto.themeName}" does not exist`);
    }

    const { sizes, ...rest } = dto;
    await this.prisma.product.update({
      where: { id: existing.id },
      data: rest as any,
    });

    if (sizes) {
      const dbSizes = await this.prisma.size.findMany({ where: { us: { in: sizes } } });
      const keepIds = dbSizes.map((s) => s.id);
      await this.prisma.productSize.deleteMany({
        where: { productId: existing.id, sizeId: { notIn: keepIds } },
      });
      for (const s of dbSizes) {
        await this.prisma.productSize.upsert({
          where: { productId_sizeId: { productId: existing.id, sizeId: s.id } },
          update: {},
          create: { productId: existing.id, sizeId: s.id, stock: 10 },
        });
      }
    }

    return this.findOne(existing.id);
  }

  async updateInventory(id: string, dto: UpdateInventoryDto) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { num: id }] },
    });
    if (!existing) throw new NotFoundException(`Product "${id}" not found`);

    const allSizes = await this.prisma.size.findMany();
    const byUs = new Map(allSizes.map((s) => [s.us, s.id]));

    for (const item of dto.items) {
      const sizeId = byUs.get(item.us);
      if (!sizeId) continue;
      await this.prisma.productSize.upsert({
        where: { productId_sizeId: { productId: existing.id, sizeId } },
        update: { stock: item.stock },
        create: { productId: existing.id, sizeId, stock: item.stock },
      });
    }

    return this.findOne(existing.id);
  }

  async remove(id: string) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { num: id }] },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!existing) throw new NotFoundException(`Product "${id}" not found`);

    if (existing._count.orderItems > 0) {
      // Soft-deactivate if referenced by historical orders
      await this.prisma.product.update({
        where: { id: existing.id },
        data: { active: false },
      });
      return { deleted: false, archived: true, id: existing.id };
    }

    await this.prisma.product.delete({ where: { id: existing.id } });
    return { deleted: true, archived: false, id: existing.id };
  }
}
