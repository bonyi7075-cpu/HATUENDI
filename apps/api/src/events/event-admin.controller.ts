import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlatformAdminGuard } from '../organisations/platform-admin.guard';
import { EventsService } from './events.service';
import { ReviewEventDto } from './dto/review-event.dto';

@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('admin/events')
export class EventAdminController {
  constructor(private readonly events: EventsService) {}
  @Get('pending') listPending() { return this.events.listPending(); }
  @Post(':eventId/review') review(@Param('eventId') id: string, @Body() dto: ReviewEventDto) {
    return this.events.review('', id, dto);
  }
  @Post(':eventId/publish') publish(@Param('eventId') id: string) {
    return this.events.publish('platform-admin', id);
  }
}
