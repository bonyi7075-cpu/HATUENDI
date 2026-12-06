import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { RequestVerificationUploadDto } from './dto/request-verification-upload.dto';
import { OrganisationsService } from './organisations.service';

type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard)
@Controller('organisations')
export class OrganisationsController {
  constructor(private readonly organisations: OrganisationsService) {}

  @Post()
  create(@Req() req: AuthRequest, @Body() dto: CreateOrganisationDto) {
    return this.organisations.create(req.user.sub, dto);
  }

  @Get('mine')
  listMine(@Req() req: AuthRequest) {
    return this.organisations.listMine(req.user.sub);
  }

  @Get(':organisationId/members')
  listMembers(@Req() req: AuthRequest, @Param('organisationId') id: string) {
    return this.organisations.listMembers(req.user.sub, id);
  }

  @Get(':organisationId')
  getMine(@Req() req: AuthRequest, @Param('organisationId') id: string) {
    return this.organisations.getMine(req.user.sub, id);
  }

  @Post(':organisationId/verification/upload-url')
  uploadVerificationDocument(@Req() req: AuthRequest, @Param('organisationId') id: string, @Body() dto: RequestVerificationUploadDto) {
    return this.organisations.createVerificationUploadUrl(req.user.sub, id, dto);
  }

  @Post(':organisationId/verification')
  submitVerification(@Req() req: AuthRequest, @Param('organisationId') id: string, @Body() dto: SubmitVerificationDto) {
    return this.organisations.submitVerification(req.user.sub, id, dto);
  }
}