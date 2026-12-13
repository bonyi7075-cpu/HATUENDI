import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { OrganisationsService } from './organisations.service';
import { SetPaymentSubaccountDto } from './dto/set-payment-subaccount.dto';
import { PlatformAdminGuard } from './platform-admin.guard';

type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('admin/organisation-verifications')
export class OrganisationAdminController {
  constructor(private readonly organisations: OrganisationsService) {}

  @Get('pending')
  listPending() {
    return this.organisations.listPending();
  }

  @Post(':organisationId/payment-subaccount')
  setPaymentSubaccount(@Req() req: AuthRequest, @Param('organisationId') id: string, @Body() dto: SetPaymentSubaccountDto) {
    return this.organisations.setPaymentSubaccount(req.user.sub, id, dto.subaccountId);
  }

  @Post(':verificationId/review')
  review(@Req() req: AuthRequest, @Param('verificationId') id: string, @Body() dto: ReviewVerificationDto) {
    return this.organisations.review(req.user.sub, id, dto);
  }
}