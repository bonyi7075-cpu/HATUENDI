import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  listPublished() {
    return this.events.listPublished();
  }

  @Post('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  createDraft(@Body() dto: CreateEventDto, @Req() request: AuthenticatedRequest) {
    const userId = request.user?.id;
    if (typeof userId !== 'string') throw new Error('Authenticated user context missing');
    return this.events.createDraft(dto, userId);
  }

  @Post('admin/:eventId/ticket-types')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  createTicketType(@Param('eventId') eventId: string, @Body() dto: CreateTicketTypeDto) {
    return this.events.createTicketType(eventId, dto);
  }

  @Post('admin/:id/publish')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  publish(@Param('id') id: string) {
    return this.events.publish(id);
  }
}
