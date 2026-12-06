import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { user?: { sub?: string } }>();
    const configured = this.config.get<string>('HATUENDI_ADMIN_USER_IDS', '');
    const adminIds = new Set(configured.split(',').map((id) => id.trim()).filter(Boolean));
    if (!request.user?.sub || !adminIds.has(request.user.sub)) {
      throw new UnauthorizedException('Platform administrator access required.');
    }
    return true;
  }
}