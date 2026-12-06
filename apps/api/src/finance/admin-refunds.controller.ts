import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlatformAdminGuard } from '../organisations/platform-admin.guard';
import { FinanceService } from './finance.service';
import { ReviewFinanceDto } from './dto/review-finance.dto';

type AuthRequest = Request & { user: { sub: string } };
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('admin/refunds')
export class AdminRefundsController {
  constructor(private readonly finance: FinanceService) {}
  @Get('pending') listPending() { return this.finance.listPendingRefunds(); }
  @Post(':refundId/review') review(@Req() req: AuthRequest, @Param('refundId') id: string, @Body() dto: ReviewFinanceDto) {
    return this.finance.reviewRefund(req.user.sub, id, dto);
  }
}
