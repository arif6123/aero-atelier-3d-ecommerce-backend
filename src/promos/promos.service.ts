import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PromoDiscountType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromoDto, UpdatePromoDto } from './promo.dto';

@Injectable()
export class PromosService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async validateCode(rawCode: string, subtotal: number) {
    const code = rawCode.trim().toUpperCase();
    const promo = await this.prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.active) {
      throw new BadRequestException('Invalid or inactive promo code');
    }
    if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Promo code has expired');
    }
    if (promo.maxUses != null && promo.usageCount >= promo.maxUses) {
      throw new BadRequestException('Promo code usage limit reached');
    }
    if (subtotal < promo.minSubtotal) {
      throw new BadRequestException(
        `Minimum subtotal of $${promo.minSubtotal} required for ${promo.code}`,
      );
    }

    const discount =
      promo.discountType === PromoDiscountType.PERCENT
        ? Math.round((subtotal * promo.discountValue) / 100)
        : Math.min(subtotal, promo.discountValue);

    return {
      valid: true,
      code: promo.code,
      description: promo.description,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      discount,
      finalSubtotal: Math.max(0, subtotal - discount),
    };
  }

  async create(dto: CreatePromoDto) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.promoCode.findUnique({ where: { code } });
    if (existing) throw new ConflictException(`Promo code "${code}" already exists`);

    return this.prisma.promoCode.create({
      data: {
        code,
        description: dto.description ?? '',
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minSubtotal: dto.minSubtotal ?? 0,
        active: dto.active ?? true,
        maxUses: dto.maxUses ?? null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async update(id: string, dto: UpdatePromoDto) {
    const existing = await this.prisma.promoCode.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Promo code not found');

    return this.prisma.promoCode.update({
      where: { id },
      data: {
        ...dto,
        code: dto.code ? dto.code.trim().toUpperCase() : undefined,
        expiresAt:
          dto.expiresAt === null
            ? null
            : dto.expiresAt
              ? new Date(dto.expiresAt)
              : undefined,
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.promoCode.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Promo code not found');
    await this.prisma.promoCode.delete({ where: { id } });
    return { deleted: true, id };
  }
}
