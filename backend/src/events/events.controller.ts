import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  listPublished() {
    return this.events.listPublished();
  }

  @Get('admin/venues')\n  @UseGuards(AuthGuard, RolesGuard)\n  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.EVENT_OPERATIONS)\n  listVenues() {\n    return this.events.listVenues();\n  }\n\n  @Get('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.EVENT_OPERATIONS)
  listAdmin() {
    return this.events.listAdmin();
  }

  @Post('admin/venues')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  createVenue(@Body() dto: CreateVenueDto) {
    return this.events.createVenue(dto);
  }

  @Post('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  createDraft(@Body() dto: CreateEventDto, @Req() request: AuthenticatedRequest) {
    const userId = request.user?.id;
    if (typeof userId !== 'string') throw new Error('Authenticated user context missing');
    return this.events.createDraft(dto, userId);
  }

  @Patch('admin/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  updateEvent(@Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.events.updateEvent(id, dto);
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

  @Post('admin/:id/cancel')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  cancel(@Param('id') id: string) {
    return this.events.cancel(id);
  }
}
