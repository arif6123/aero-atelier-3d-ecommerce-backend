import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { PromoDiscountType } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreatePromoDto {
  @ApiProperty({ example: 'AERO20' })
  @IsString()
  code!: string;

  @ApiPropertyOptional({ example: '20% off flagship drop' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: PromoDiscountType, example: PromoDiscountType.PERCENT })
  @IsEnum(PromoDiscountType)
  discountType!: PromoDiscountType;

  @ApiProperty({ example: 20 })
  @IsInt()
  @Min(1)
  discountValue!: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  minSubtotal?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number | null;

  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string | null;
}

export class UpdatePromoDto extends PartialType(CreatePromoDto) {}

export class ValidatePromoDto {
  @ApiProperty({ example: 'AERO20' })
  @IsString()
  code!: string;

  @ApiProperty({ example: 210 })
  @IsInt()
  @Min(0)
  subtotal!: number;
}
