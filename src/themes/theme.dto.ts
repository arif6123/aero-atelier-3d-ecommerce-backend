import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateThemeDto {
  @ApiProperty({ example: 'Obsidian' })
  @IsString()
  name!: string;

  @ApiProperty({ example: '#202226' }) @IsString() bgA!: string;
  @ApiProperty({ example: '#383C44' }) @IsString() bgB!: string;
  @ApiProperty({ example: '#111214' }) @IsString() bgDeep!: string;
  @ApiProperty({ example: '#4D535E' }) @IsString() glow!: string;
  @ApiProperty({ example: '#F4F4F0' }) @IsString() ink!: string;
  @ApiProperty({ example: '#B5B8BE' }) @IsString() sub!: string;
  @ApiProperty({ example: '#141518' }) @IsString() esp!: string;
  @ApiProperty({ example: '#E2C675' }) @IsString() gold!: string;
  @ApiProperty({ example: '#E2C675' }) @IsString() burnt!: string;
  @ApiProperty({ example: '#E2C675' }) @IsString() tip!: string;
  @ApiProperty({ example: '#F2E4B5' }) @IsString() pale!: string;
  @ApiProperty({ example: '#000000' }) @IsString() sh!: string;
  @ApiProperty({ example: '#EAECEF' }) @IsString() disc!: string;
  @ApiProperty({ example: '#141518' }) @IsString() keyInk!: string;
  @ApiProperty({ example: '#E2C675' }) @IsString() hexS!: string;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  dark?: boolean;
}

export class UpdateThemeDto extends PartialType(CreateThemeDto) {}
