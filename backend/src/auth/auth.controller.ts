import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.register(dto);
    response.cookie(this.auth.cookieName(), result.token, this.auth.cookieOptions());
    return { user: result.user };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.login(dto);
    response.cookie(this.auth.cookieName(), result.token, this.auth.cookieOptions());
    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const token = request.cookies?.[this.auth.cookieName()] as string | undefined;
    if (token) await this.auth.logout(token);
    response.clearCookie(this.auth.cookieName(), this.auth.cookieOptions());
    return { success: true };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getMe(@Req() request: Request & { user?: unknown }) {
    return { user: request.user };
  }
}
