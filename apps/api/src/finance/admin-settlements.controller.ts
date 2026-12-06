import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlatformAdminGuard } from '../organisations/platform-admin.guard';
import { FinanceService } from './finance.service';
import { MarkSettlementPaidDto, ReviewFinanceDto } from './dto/review-finance.dto';

type AuthRequest = Request & { user: { sub: string } };
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('admin/settlements')
export class AdminSettlementsController {
  constructor(private readonly finance: FinanceService) {}
  @Get('pending') listPending() { return this.finance.listPendingSettlements(); }
  @Post(':settlementId/review') review(@Req() req: AuthRequest, @Param('settlementId') id: string, @Body() dto: ReviewFinanceDto) {
    return this.finance.reviewSettlement(req.user.sub, id, dto);
  }
  @Post(':settlementId/mark-paid') markPaid(@Req() req: AuthRequest, @Param('settlementId') id: string, @Body() dto: MarkSettlementPaidDto) {
    return this.finance.markSettlementPaid(req.user.sub, id, dto.payoutReference);
  }
}
