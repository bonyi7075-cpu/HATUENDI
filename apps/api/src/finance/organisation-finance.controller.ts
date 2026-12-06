import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequestSettlementDto } from './dto/request-settlement.dto';
import { FinanceService } from './finance.service';

type AuthRequest = Request & { user: { sub: string } };
@UseGuards(JwtAuthGuard)
@Controller('organisations/:organisationId')
export class OrganisationFinanceController {
  constructor(private readonly finance: FinanceService) {}
  @Get('finance/summary')
  summary(@Req() req: AuthRequest, @Param('organisationId') id: string) { return this.finance.organisationSummary(req.user.sub, id); }
  @Post('settlements')
  requestSettlement(@Req() req: AuthRequest, @Param('organisationId') id: string, @Body() dto: RequestSettlementDto) {
    return this.finance.requestSettlement(req.user.sub, id, dto);
  }
  @Get('settlements')
  settlements(@Req() req: AuthRequest, @Param('organisationId') id: string) { return this.finance.listOrganisationSettlements(req.user.sub, id); }
}
