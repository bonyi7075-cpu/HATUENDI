import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaymentsService } from './payments.service';

class ScanTicketDto { @IsString() @Length(20, 200) qrToken!: string; }
type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard)
@Controller('gate/events')
export class GateController {
  constructor(private readonly payments: PaymentsService) {}
  @Post(':eventId/scan')
  scan(@Req() req: AuthRequest, @Param('eventId') eventId: string, @Body() dto: ScanTicketDto) {
    return this.payments.scanTicket(req.user.sub, eventId, dto.qrToken);
  }
}
