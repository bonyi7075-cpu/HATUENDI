import { Controller, Get, Param, Query } from '@nestjs/common';
import { EventsService } from './events.service';

@Controller('public/events')
export class PublicEventsController {
  constructor(private readonly events: EventsService) {}
  @Get() list(@Query('city') city?: string) { return this.events.publicList(city); }
  @Get(':slug') detail(@Param('slug') slug: string) { return this.events.publicDetail(slug); }
}
