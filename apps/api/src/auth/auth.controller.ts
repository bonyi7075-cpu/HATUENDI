import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { EmailDto } from './dto/email.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TokenDto } from './dto/token.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

interface RequestWithUser extends Request {
  user: { sub: string };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('verify-email')
  verifyEmail(@Body() dto: TokenDto) {
    return this.auth.verifyEmail(dto.token);
  }

  @Post('resend-verification')
  resendVerification(@Body() dto: EmailDto) {
    return this.auth.resendVerification(dto.email);
  }

  @Post('login')
  login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.auth.login(dto, {
      ipAddress: request.ip,
      userAgent: request.get('user-agent'),
    });
  }

  @Post('refresh')
  refresh(@Body() dto: TokenDto, @Req() request: Request) {
    return this.auth.refresh(dto.token, {
      ipAddress: request.ip,
      userAgent: request.get('user-agent'),
    });
  }

  @Post('logout')
  logout(@Body() dto: TokenDto) {
    return this.auth.logout(dto.token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@Req() request: RequestWithUser) {
    return this.auth.getProfile(request.user.sub);
  }
}
