import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CheckInDto } from './dto/check-in.dto';
import { GatesService } from './gates.service';
type AuthRequest=Request & {user:{sub:string}};
@UseGuards(JwtAuthGuard)
@Controller('gate/events')
export class GatesController {
 constructor(private readonly gates:GatesService){}
 @Post(':eventId/check-in') checkIn(@Req() req:AuthRequest,@Param('eventId') eventId:string,@Body() dto:CheckInDto){return this.gates.checkIn(req.user.sub,eventId,dto.ticketCode);}
}