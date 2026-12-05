import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CheckInDto } from './dto/check-in.dto';
import { TicketsService } from './tickets.service';

@Controller('tickets')
@UseGuards(AuthGuard)
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get('me')
  mine(@Req() request: AuthenticatedRequest) {
    const id = request.user?.id;
    if (typeof id !== 'string') throw new Error('Authenticated user context missing');
    return this.tickets.mine(id);
  }

  @Post('check-in')
  @UseGuards(RolesGuard)
  @Roles(Role.DOOR_STAFF, Role.EVENT_OPERATIONS, Role.ADMIN, Role.SUPER_ADMIN)
  checkIn(@Body() dto: CheckInDto, @Req() request: AuthenticatedRequest) {
    const id = request.user?.id;
    if (typeof id !== 'string') throw new Error('Authenticated user context missing');
    return this.tickets.checkIn(dto.token, id);
  }
}
