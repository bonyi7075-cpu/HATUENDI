import { Body, Controller, Get, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { EmailDto } from './dto/email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TokenDto } from './dto/token.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

interface RequestWithUser extends Request {
  user: { sub: string };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly config: ConfigService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) { return this.auth.register(dto); }

  @Post('verify-email')
  verifyEmail(@Body() dto: TokenDto) { return this.auth.verifyEmail(dto.token); }

  @Post('resend-verification')
  resendVerification(@Body() dto: EmailDto) { return this.auth.resendVerification(dto.email); }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) { return this.auth.requestPasswordReset(dto.email); }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.newPassword); }

  // Native/mobile clients may continue using the explicit token-pair endpoints below.
  @Post('login')
  login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.auth.login(dto, { ipAddress: request.ip, userAgent: request.get('user-agent') });
  }

  @Post('refresh')
  refresh(@Body() dto: TokenDto, @Req() request: Request) {
    return this.auth.refresh(dto.token, { ipAddress: request.ip, userAgent: request.get('user-agent') });
  }

  @Post('logout')
  logout(@Body() dto: TokenDto) { return this.auth.logout(dto.token); }

  // Browser clients use HttpOnly refresh cookies; refresh tokens never enter JavaScript.
  @Post('web/login')
  async webLogin(@Body() dto: LoginDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.assertBrowserOrigin(request);
    const pair = await this.auth.login(dto, { ipAddress: request.ip, userAgent: request.get('user-agent') });
    this.setRefreshCookie(response, pair.refreshToken);
    const { refreshToken: _refreshToken, ...publicPair } = pair;
    return publicPair;
  }

  @Post('web/refresh')
  async webRefresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.assertBrowserOrigin(request);
    const token = this.readCookie(request, 'hatuendi_refresh');
    if (!token) throw new UnauthorizedException('Browser session has expired. Sign in again.');
    const pair = await this.auth.refresh(token, { ipAddress: request.ip, userAgent: request.get('user-agent') });
    this.setRefreshCookie(response, pair.refreshToken);
    const { refreshToken: _refreshToken, ...publicPair } = pair;
    return publicPair;
  }

  @Post('web/logout')
  async webLogout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.assertBrowserOrigin(request);
    const token = this.readCookie(request, 'hatuendi_refresh');
    if (token) await this.auth.logout(token);
    response.clearCookie('hatuendi_refresh', { httpOnly: true, secure: this.isSecureCookie(), sameSite: 'lax', path: '/api/v1/auth/web' });
    return { message: 'Signed out.' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@Req() request: RequestWithUser) { return this.auth.getProfile(request.user.sub); }

  private setRefreshCookie(response: Response, token: string) {
    response.cookie('hatuendi_refresh', token, {
      httpOnly: true, secure: this.isSecureCookie(), sameSite: 'lax',
      path: '/api/v1/auth/web', maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }

  private isSecureCookie() {
    return !['development', 'test'].includes(this.config.get<string>('NODE_ENV', 'development'));
  }

  private readCookie(request: Request, name: string): string | undefined {
    const entry = request.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`));
    if (!entry) return undefined;
    try { return decodeURIComponent(entry.slice(name.length + 1)); } catch { return undefined; }
  }

  private assertBrowserOrigin(request: Request) {
    const origin = request.get('origin');
    const allowed = this.config.get<string>('CORS_ORIGINS', 'http://localhost:3000')
      .split(',').map(value => value.trim()).filter(Boolean);
    if (!origin || !allowed.includes(origin)) throw new UnauthorizedException('Invalid browser request origin.');
  }
}
