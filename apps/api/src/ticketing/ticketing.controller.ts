import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateTicketCategoryDto } from './dto/create-ticket-category.dto';
import { ReserveTicketsDto } from './dto/reserve-tickets.dto';
import { TicketingService } from './ticketing.service';
type AuthRequest=Request & {user:{sub:string}};
@Controller()
export class TicketingController {
 constructor(private readonly tickets:TicketingService){}
 @Get('events/:eventId/ticket-categories') list(@Param('eventId') eventId:string){return this.tickets.listPublic(eventId);}
 @UseGuards(JwtAuthGuard)
 @Post('events/:eventId/ticket-categories') create(@Req() req:AuthRequest,@Param('eventId') eventId:string,@Body() dto:CreateTicketCategoryDto){return this.tickets.createCategory(req.user.sub,eventId,dto);}
 @UseGuards(JwtAuthGuard)
 @Post('ticket-orders') reserve(@Req() req:AuthRequest,@Body() dto:ReserveTicketsDto){return this.tickets.reserve(req.user.sub,dto);}
 @UseGuards(JwtAuthGuard)
 @Get('ticket-orders') listOrders(@Req() req:AuthRequest){return this.tickets.listOrders(req.user.sub);}
 @UseGuards(JwtAuthGuard)
 @Get('ticket-orders/:reference') order(@Req() req:AuthRequest,@Param('reference') reference:string){return this.tickets.getOrder(req.user.sub,reference);}
}