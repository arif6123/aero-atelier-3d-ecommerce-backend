import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class SizeStockInputDto {
  @ApiProperty({ example: '10' })
  @IsString()
  us!: string;

  @ApiProperty({ example: 12 })
  @IsInt()
  @Min(0)
  stock!: number;
}

export class UpdateInventoryDto {
  @ApiProperty({ type: [SizeStockInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SizeStockInputDto)
  items!: SizeStockInputDto[];
}

export class CreateProductDto {
  @ApiProperty({ example: '17' })
  @IsString()
  num!: string;

  @ApiProperty({ example: 'Aero Pulse' })
  @IsString()
  model!: string;

  @ApiProperty({ example: 'Ember' })
  @IsString()
  themeName!: string;

  @ApiProperty({ example: 'Sneakers' })
  @IsString()
  cat!: string;

  @ApiProperty({ example: 'unisex' })
  @IsString()
  gender!: string;

  @ApiProperty({ example: 175 })
  @IsInt()
  @Min(1)
  price!: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  @ApiPropertyOptional({ example: 1024 })
  @IsOptional()
  @IsInt()
  @Min(1)
  w?: number;

  @ApiPropertyOptional({ example: 768 })
  @IsOptional()
  @IsInt()
  @Min(1)
  h?: number;

  @ApiPropertyOptional({ example: [0, 0, 1, 1] })
  @IsOptional()
  @IsArray()
  bbox?: number[];

  @ApiProperty({ example: '/uploads/images/custom-shoe.png' })
  @IsString()
  url!: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isLocal?: boolean;

  @ApiPropertyOptional({
    example: ['Plushfoam sole', 'CUSHION', 'Breathable knit', 'UPPER', 'Recycled laces', 'ECO'],
  })
  @IsOptional()
  @IsArray()
  specs?: string[];

  @ApiPropertyOptional({
    example: ['ENGINEERED KNIT', 'NITRO CORE', 'TRACTION OUTSOLE'],
  })
  @IsOptional()
  @IsArray()
  callouts?: string[];

  @ApiPropertyOptional({
    example: [[40, 42, 'tl'], [56, 68, 'tr'], [32, 80, 'bl']],
  })
  @IsOptional()
  @IsArray()
  pins?: unknown[];

  @ApiProperty({ example: 'Sculpted architectural runner built for city speed.' })
  @IsString()
  desc!: string;

  @ApiPropertyOptional({ example: '4.9 ★ · 120 VERIFIED' })
  @IsOptional()
  @IsString()
  rating?: string;

  @ApiPropertyOptional({ example: '/uploads/models/custom-shoe.glb' })
  @IsOptional()
  @IsString()
  modelGlb?: string | null;

  @ApiPropertyOptional({ example: 3.14159 })
  @IsOptional()
  @IsNumber()
  modelRotY?: number | null;

  @ApiPropertyOptional({ example: 17 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: ['8', '9', '10', '11'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sizes?: string[];
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
