import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { AuthUser, RequestWithId } from '../../common/types/express-request.js';
import { CurrentUser, RequirePermission } from '../auth/decorators.js';
import { CreateRoleDto, SetPermissionsDto, UpdateRoleDto } from './roles.dto.js';
import { RolesService } from './roles.service.js';

const Id = () => Param('id', ParseUUIDPipe);

// `roles.manage` is locked to the SUPERADMIN (see permissions.ts).
@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @RequirePermission('roles.read', 'users.create', 'users.update')
  @Get()
  list(@CurrentUser() viewer: AuthUser) {
    return this.roles.list(viewer);
  }

  @RequirePermission('roles.manage')
  @Get('matrix')
  matrix() {
    return this.roles.matrix();
  }

  @RequirePermission('roles.manage')
  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateRoleDto, @Req() req: RequestWithId) {
    return this.roles.create(actor, dto, req.ip);
  }

  @RequirePermission('roles.manage')
  @Patch(':id')
  update(
    @CurrentUser() actor: AuthUser,
    @Id() id: string,
    @Body() dto: UpdateRoleDto,
    @Req() req: RequestWithId,
  ) {
    return this.roles.update(actor, id, dto, req.ip);
  }

  @RequirePermission('roles.manage')
  @Patch(':id/deactivate')
  deactivate(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.roles.deactivate(actor, id, req.ip);
  }

  @RequirePermission('roles.manage')
  @Patch(':id/reactivate')
  reactivate(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.roles.reactivate(actor, id, req.ip);
  }

  @RequirePermission('roles.manage')
  @Put(':id/permissions')
  @HttpCode(200)
  setPermissions(
    @CurrentUser() actor: AuthUser,
    @Id() id: string,
    @Body() dto: SetPermissionsDto,
    @Req() req: RequestWithId,
  ) {
    return this.roles.setPermissions(actor, id, dto.permissions, req.ip);
  }
}
