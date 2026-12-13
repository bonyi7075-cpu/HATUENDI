import { Controller, Get, Headers, Param, Post, Req, UseGuards, Body } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaymentsService } from './payments.service';
type AuthRequest=Request & {user:{sub:string}};
@Controller()
export class PaymentsController {
 constructor(private readonly payments:PaymentsService){}
 @UseGuards(JwtAuthGuard)
 @Post('ticket-orders/:reference/payments') initiate(@Req() req:AuthRequest,@Param('reference') ref:string){return this.payments.initiate(req.user.sub,ref);}
 @Post('webhooks/flutterwave')
 webhook(@Headers('verif-hash') signature:string|undefined,@Body() body:{data?:{id?:number|string;tx_ref?:string;status?:string}}){return this.payments.handleWebhook(signature,body);}
}