import { Controller, Get, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { AuthUser } from '../../common/types/express-request.js';
import { CurrentUser, RequirePermission } from '../auth/decorators.js';
import { ACTIVITY_CATEGORIES, ActivityCategory } from './activity.js';
import { AuditService } from './audit.service.js';

class AuditQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit = 50;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @IsOptional()
  @IsIn(ACTIVITY_CATEGORIES)
  category?: ActivityCategory;
}

// Needs at least one activity.read.* permission; AuditService limits what each role sees.
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @RequirePermission('activity.read.security', 'activity.read.users', 'activity.read.system')
  @Get()
  list(@CurrentUser() viewer: AuthUser, @Query() query: AuditQuery) {
    return this.audit.list(viewer, query.limit, query.offset, query.category);
  }
}
