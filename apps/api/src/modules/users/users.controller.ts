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
import { Role } from '../../generated/prisma/client.js';
import { AuthUser, RequestWithId } from '../../common/types/express-request.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from './users.dto.js';
import { UsersService } from './users.service.js';

const Id = () => Param('id', ParseUUIDPipe);

// Mutations are limited to SUPERADMIN and ADMIN here; UsersService then enforces
// which target roles each of them may manage.
@Roles(Role.SUPERADMIN, Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Roles(Role.SUPERADMIN, Role.ADMIN, Role.MANAGER)
  @Get()
  list() {
    return this.users.list();
  }

  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateUserDto, @Req() req: RequestWithId) {
    return this.users.create(actor, dto, req.ip);
  }

  @Patch(':id')
  update(
    @CurrentUser() actor: AuthUser,
    @Id() id: string,
    @Body() dto: UpdateUserDto,
    @Req() req: RequestWithId,
  ) {
    return this.users.update(actor, id, dto, req.ip);
  }

  @Patch(':id/deactivate')
  deactivate(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.users.deactivate(actor, id, req.ip);
  }

  @Patch(':id/reactivate')
  reactivate(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.users.reactivate(actor, id, req.ip);
  }

  @Post(':id/unlock')
  @HttpCode(200)
  unlock(@CurrentUser() actor: AuthUser, @Id() id: string, @Req() req: RequestWithId) {
    return this.users.unlock(actor, id, req.ip);
  }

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
