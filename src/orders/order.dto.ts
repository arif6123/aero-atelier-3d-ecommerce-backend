import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class OrderItemInputDto {
  @ApiProperty({ example: '13' })
  @IsString()
  num!: string;

  @ApiProperty({ example: '10.5' })
  @IsString()
  size!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  qty!: number;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'Aarav Rahman' })
  @IsString()
  customerName!: string;

  @ApiProperty({ example: '742 Horizon Ave, Suite 9B · New York, NY 10013' })
  @IsString()
  customerAddress!: string;

  @ApiProperty({ example: 'express', enum: ['standard', 'express'] })
  @IsIn(['standard', 'express'])
  delivery!: 'standard' | 'express';

  @ApiProperty({ example: 'VISA •••• 4242' })
  @IsString()
  payRail!: string;

  @ApiPropertyOptional({ example: 'AERO20' })
  @IsOptional()
  @IsString()
  promoCode?: string | null;

  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.AIR_TRANSIT })
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}
