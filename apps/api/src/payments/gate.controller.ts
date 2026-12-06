import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaymentsService } from './payments.service';
import { ScanTicketDto } from './dto/scan-ticket.dto';
type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard)
@Controller()
export class GateController {
  constructor(private readonly payments: PaymentsService) {}
  @Get('gate/events')
  assignedEvents(@Req() req: AuthRequest) { return this.payments.listGateEvents(req.user.sub); }
  @Post('events/:eventId/scan')
  scan(@Req() req: AuthRequest, @Param('eventId') eventId: string, @Body() dto: ScanTicketDto) {
    return this.payments.scanTicket(req.user.sub, eventId, dto.qrToken);
  }
}
