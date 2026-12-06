import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsService } from './events.service';
type AuthRequest=Request & {user:{sub:string}};

@Controller('events')
export class EventsController {
  constructor(private readonly events:EventsService){}
  @Get('upcoming') publicUpcoming(@Query('city') city?:string){return this.events.publicUpcoming(city);}
  @UseGuards(JwtAuthGuard)
  @Post('organisations/:organisationId') create(@Req() req:AuthRequest,@Param('organisationId') orgId:string,@Body() dto:CreateEventDto){return this.events.create(req.user.sub,orgId,dto);}
  @UseGuards(JwtAuthGuard)
  @Get('organisations/:organisationId/mine') listMine(@Req() req:AuthRequest,@Param('organisationId') orgId:string){return this.events.listMine(req.user.sub,orgId);}
  @UseGuards(JwtAuthGuard)
  @Get(':eventId/mine') getMine(@Req() req:AuthRequest,@Param('eventId') id:string){return this.events.getMine(req.user.sub,id);}
  @UseGuards(JwtAuthGuard)
  @Post(':eventId/submit') submit(@Req() req:AuthRequest,@Param('eventId') id:string){return this.events.submit(req.user.sub,id);}
  @UseGuards(JwtAuthGuard)
  @Post(':eventId/publish') publish(@Req() req:AuthRequest,@Param('eventId') id:string){return this.events.publish(req.user.sub,id);}
}