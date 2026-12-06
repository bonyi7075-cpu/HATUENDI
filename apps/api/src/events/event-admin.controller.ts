import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlatformAdminGuard } from '../organisations/platform-admin.guard';
import { EventsService } from './events.service';
import { ReviewEventDto } from './dto/review-event.dto';

type AuthRequest = Request & { user: { sub: string } };

@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('admin/events')
export class EventAdminController {
  constructor(private readonly events: EventsService) {}
  @Get('pending') listPending() { return this.events.listPending(); }
  @Post(':eventId/review') review(@Req() req: AuthRequest, @Param('eventId') id: string, @Body() dto: ReviewEventDto) {
    return this.events.review(req.user.sub, id, dto);
  }
  @Post(':eventId/publish') publish(@Req() req: AuthRequest, @Param('eventId') id: string) {
    return this.events.publish(req.user.sub, id);
  }
}
