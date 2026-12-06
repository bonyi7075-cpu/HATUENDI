import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentsService } from './payments.service';

type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard)
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}
  @Post('payments/orders')
  createOrder(@Req() req: AuthRequest, @Body() dto: CreateOrderDto) {
    return this.payments.createOrder(req.user.sub, dto);
  }
  @Get('payments/orders/:reference')
  getOrder(@Req() req: AuthRequest, @Param('reference') reference: string) {
    return this.payments.getOrder(req.user.sub, reference);
  }
  @Get('tickets/mine')
  myTickets(@Req() req: AuthRequest) { return this.payments.myTickets(req.user.sub); }
}
