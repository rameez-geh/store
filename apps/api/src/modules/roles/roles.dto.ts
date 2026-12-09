import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../auth/decorators.js';

// Custom ranks start at 1: rank 0 belongs to the SUPERADMIN. A lower number is more powerful.
const MIN_RANK = 1;
const MAX_RANK = 1000;

export class CreateRoleDto {
  @Trim()
  @IsString()
  @Length(1, 50)
  name!: string;

  // Optional display name for the Arabic interface. Empty means "not set".
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(50)
  nameAr?: string;

  @IsInt()
  @Min(MIN_RANK)
  @Max(MAX_RANK)
  rank!: number;
}

export class UpdateRoleDto {
  @IsOptional()
  @Trim()
  @IsString()
  @Length(1, 50)
  name?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(50)
  nameAr?: string;

  @IsOptional()
  @IsInt()
  @Min(MIN_RANK)
  @Max(MAX_RANK)
  rank?: number;
}

export class SetPermissionsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  permissions!: string[];
}
