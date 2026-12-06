import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventsService } from './events.service';

type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard)
@Controller()
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Post('organisations/:organisationId/events')
  create(@Req() req: AuthRequest, @Param('organisationId') organisationId: string, @Body() dto: CreateEventDto) {
    return this.events.create(req.user.sub, organisationId, dto);
  }
  @Get('organisations/:organisationId/events')
  listOrganisation(@Req() req: AuthRequest, @Param('organisationId') organisationId: string) {
    return this.events.listOrganisation(req.user.sub, organisationId);
  }
  @Patch('events/:eventId')
  update(@Req() req: AuthRequest, @Param('eventId') eventId: string, @Body() dto: UpdateEventDto) {
    return this.events.update(req.user.sub, eventId, dto);
  }
  @Post('events/:eventId/submit')
  submit(@Req() req: AuthRequest, @Param('eventId') eventId: string) {
    return this.events.submit(req.user.sub, eventId);
  }
}
