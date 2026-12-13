import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PromosService } from '../promos/promos.service';
import { CreateOrderDto } from './order.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promosService: PromosService,
  ) {}

  findAll() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  async findByNumber(orderNumber: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order) throw new NotFoundException(`Order "${orderNumber}" not found`);
    return order;
  }

  async create(dto: CreateOrderDto) {
    const nums = Array.from(new Set(dto.items.map((i) => i.num)));
    const products = await this.prisma.product.findMany({
      where: { num: { in: nums } },
      include: { sizes: { include: { size: true } } },
    });
    const byNum = new Map(products.map((p) => [p.num, p]));

    let subtotal = 0;
    const orderItemsData: Array<{
      productId: string;
      productNum: string;
      productModel: string;
      themeName: string;
      sizeUs: string;
      unitPrice: number;
      qty: number;
    }> = [];

    const stockDecrements: Array<{ productSizeId: string; qty: number }> = [];

    for (const item of dto.items) {
      const prod = byNum.get(item.num);
      if (!prod) {
        throw new BadRequestException(`Product #${item.num} does not exist`);
      }

      const ps = prod.sizes.find((s) => s.size.us === item.size);
      if (ps) {
        if (ps.stock < item.qty) {
          throw new BadRequestException(
            `Insufficient stock for ${prod.model} (US ${item.size}): only ${ps.stock} available`,
          );
        }
        stockDecrements.push({ productSizeId: ps.id, qty: item.qty });
      }

      subtotal += prod.price * item.qty;
      orderItemsData.push({
        productId: prod.id,
        productNum: prod.num,
        productModel: prod.model,
        themeName: prod.themeName,
        sizeUs: item.size,
        unitPrice: prod.price,
        qty: item.qty,
      });
    }

    let discount = 0;
    let appliedCode: string | null = null;
    if (dto.promoCode && dto.promoCode.trim()) {
      const validated = await this.promosService.validateCode(dto.promoCode, subtotal);
      discount = validated.discount;
      appliedCode = validated.code;
    }

    const shippingCost = dto.delivery === 'express' ? 15 : 0;
    const total = Math.max(0, subtotal - discount + shippingCost);
    const earnedPoints = Math.max(180, total * 2);
    const orderNumber = `AD-${Math.floor(10000 + Math.random() * 89999)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      for (const dec of stockDecrements) {
        await tx.productSize.update({
          where: { id: dec.productSizeId },
          data: { stock: { decrement: dec.qty } },
        });
      }

      if (appliedCode) {
        await tx.promoCode.update({
          where: { code: appliedCode },
          data: { usageCount: { increment: 1 } },
        });
      }

      return tx.order.create({
        data: {
          orderNumber,
          customerName: dto.customerName,
          customerAddress: dto.customerAddress,
          delivery: dto.delivery,
          payRail: dto.payRail,
          promoCode: appliedCode,
          subtotal,
          discount,
          shippingCost,
          total,
          earnedPoints,
          status: OrderStatus.CONFIRMED,
          items: { create: orderItemsData },
        },
        include: { items: true },
      });
    });

    return order;
  }

  async updateStatus(id: string, status: OrderStatus) {
    const existing = await this.prisma.order.findFirst({
      where: { OR: [{ id }, { orderNumber: id }] },
    });
    if (!existing) throw new NotFoundException('Order not found');

    return this.prisma.order.update({
      where: { id: existing.id },
      data: { status },
      include: { items: true },
    });
  }
}
