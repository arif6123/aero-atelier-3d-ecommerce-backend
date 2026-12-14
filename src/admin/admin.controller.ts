import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Admin & Health')
@Controller()
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      service: 'aero-atelier-backend',
      timestamp: new Date().toISOString(),
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('admin/stats')
  async stats() {
    const [productsCount, activeProductsCount, themesCount, promosCount, orders, lowStock] =
      await Promise.all([
        this.prisma.product.count(),
        this.prisma.product.count({ where: { active: true } }),
        this.prisma.theme.count(),
        this.prisma.promoCode.count({ where: { active: true } }),
        this.prisma.order.findMany({
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        }),
        this.prisma.productSize.count({ where: { stock: { lte: 4 } } }),
      ]);

    const nonCancelled = orders.filter((o) => o.status !== 'CANCELLED');
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const totalUnitsSold = nonCancelled.reduce(
      (sum, o) => sum + o.items.reduce((s, it) => s + it.qty, 0),
      0,
    );

    const statusBreakdown: Record<string, number> = {
      CONFIRMED: 0,
      QC_INSPECT: 0,
      AIR_TRANSIT: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };
    for (const o of orders) {
      statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
    }

    return {
      totalRevenue,
      totalOrders: orders.length,
      totalUnitsSold,
      productsCount,
      activeProductsCount,
      themesCount,
      activePromosCount: promosCount,
      lowStockSkus: lowStock,
      statusBreakdown,
      recentOrders: orders.slice(0, 6),
    };
  }
}
