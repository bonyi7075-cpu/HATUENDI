import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequestRefundDto } from './dto/request-refund.dto';
import { FinanceService } from './finance.service';

type AuthRequest = Request & { user: { sub: string } };
@UseGuards(JwtAuthGuard)
@Controller('payments/orders')
export class RefundsController {
  constructor(private readonly finance: FinanceService) {}
  @Post(':reference/refund-requests')
  request(@Req() req: AuthRequest, @Param('reference') reference: string, @Body() dto: RequestRefundDto) {
    return this.finance.requestRefund(req.user.sub, reference, dto.reason);
  }
}
