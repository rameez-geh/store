import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CookieOptions, Response } from 'express';
import { AuthUser, RequestWithId } from '../../common/types/express-request.js';
import { REFRESH_COOKIE, REFRESH_COOKIE_PATH } from './auth.constants.js';
import { ChangePasswordDto, LoginDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { AllowPendingPasswordChange, CurrentUser, Public } from './decorators.js';

@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService,
  ) {
    this.cookie = {
      httpOnly: true,
      secure: config.get('NODE_ENV') === 'production',
      sameSite: 'strict',
      path: REFRESH_COOKIE_PATH,
    };
  }

  private setRefreshCookie(res: Response, token: string, expires: Date): void {
    res.cookie(REFRESH_COOKIE, token, { ...this.cookie, expires });
  }

  private refreshCookie(req: RequestWithId): string | undefined {
    const value: unknown = req.cookies?.[REFRESH_COOKIE];
    return typeof value === 'string' ? value : undefined;
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() req: RequestWithId,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, expiresAt, user } = await this.auth.login(
      dto.email,
      dto.password,
      req.ip,
    );
    this.setRefreshCookie(res, refreshToken, expiresAt);
    return { accessToken, user };
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: RequestWithId, @Res({ passthrough: true }) res: Response) {
    const { accessToken, refreshToken, expiresAt, user } = await this.auth.refresh(
      this.refreshCookie(req),
      req.ip,
    );
    this.setRefreshCookie(res, refreshToken, expiresAt);
    return { accessToken, user };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: RequestWithId, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(this.refreshCookie(req), req.ip);
    res.clearCookie(REFRESH_COOKIE, this.cookie);
  }

  @Post('logout-all')
  @HttpCode(204)
  async logoutAll(
    @CurrentUser() user: AuthUser,
    @Req() req: RequestWithId,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logoutAll(user, req.ip);
    res.clearCookie(REFRESH_COOKIE, this.cookie);
  }

  @AllowPendingPasswordChange()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }

  @AllowPendingPasswordChange()
  @Post('change-password')
  @HttpCode(204)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: RequestWithId,
  ) {
    await this.auth.changePassword(user, dto.currentPassword, dto.newPassword, req.ip);
  }
}
