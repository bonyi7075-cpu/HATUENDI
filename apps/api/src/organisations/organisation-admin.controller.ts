import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { OrganisationsService } from './organisations.service';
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

  @Get(':verificationId/documents')
  documents(@Param('verificationId') id: string) {
    return this.organisations.getVerificationDocuments(id);
  }

  @Post(':verificationId/review')
  review(@Req() req: AuthRequest, @Param('verificationId') id: string, @Body() dto: ReviewVerificationDto) {
    return this.organisations.review(req.user.sub, id, dto);
  }
}