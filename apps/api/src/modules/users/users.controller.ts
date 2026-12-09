import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { AuthUser, RequestWithId } from '../../common/types/express-request.js';
import { CurrentUser, RequirePermission } from '../auth/decorators.js';
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from './users.dto.js';
import { UsersService } from './users.service.js';

const Id = () => Param('id', ParseUUIDPipe);

// Each action needs its permission; UsersService then applies the rank rule (ADR 0007).
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @RequirePermission('users.read')
  @Get()
  list(@CurrentUser() actor: AuthUser) {
    return this.users.list(actor);
  }

  @RequirePermission('users.create')
  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateUserDto, @Req() req: RequestWithId) {
    return this.users.create(actor, dto, req.ip);
  }

  @RequirePermission('users.update')
  @Patch(':id')
  update(
    @CurrentUser() actor: AuthUser,
    @Id() id: string,
    @Body() dto: UpdateUserDto,
    @Req() req: RequestWithId,
  ) {
    return this.users.update(actor, id, dto, req.ip);
  }

  @RequirePermission('users.deactivate')
  @Patch(':id/deactivate')
  deactivate(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.users.deactivate(actor, id, req.ip);
  }

  @RequirePermission('users.deactivate')
  @Patch(':id/reactivate')
  reactivate(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.users.reactivate(actor, id, req.ip);
  }

  @RequirePermission('users.reset_password')
  @Post(':id/unlock')
  @HttpCode(200)
  unlock(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.users.unlock(actor, id, req.ip);
  }

  @RequirePermission('users.reset_password')
  @Post(':id/reset-password')
  @HttpCode(204)
  async resetPassword(
    @CurrentUser() actor: AuthUser,
    @Id() id: string,
    @Body() dto: ResetPasswordDto,
    @Req() req: RequestWithId,
  ) {
    await this.users.resetPassword(actor, id, dto.password, req.ip);
  }

  @RequirePermission('users.revoke_sessions')
  @Post(':id/revoke-sessions')
  @HttpCode(204)
  async revokeSessions(
    @CurrentUser() actor: AuthUser,
    @Id() id: string,
    @Req() req: RequestWithId,
  ) {
    await this.users.revokeSessions(actor, id, req.ip);
  }
}
