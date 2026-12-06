import { Body, Controller, Get, Post, Query, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { PaymentsService } from './payments.service';

@Controller('payments/pesapal')
export class PesapalWebhookController {
  constructor(private readonly payments: PaymentsService, private readonly config: ConfigService) {}

  @Get('callback')
  async callback(@Query('OrderTrackingId') trackingId: string, @Query('OrderMerchantReference') reference: string, @Res() res: Response) {
    try { await this.payments.reconcilePesapal(trackingId, reference); } catch { /* Customer returns to status page; IPN retries and order polling remain available. */ }
    const base = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    return res.redirect(`${base.replace(/\/$/, '')}/checkout/result?reference=${encodeURIComponent(reference || '')}`);
  }

  @Post('ipn')
  async ipn(@Body() body: { OrderTrackingId?: string; OrderMerchantReference?: string }) {
    const trackingId = body.OrderTrackingId || '';
    const reference = body.OrderMerchantReference || '';
    try {
      await this.payments.reconcilePesapal(trackingId, reference);
      return { orderNotificationType: 'IPNCHANGE', orderTrackingId: trackingId, orderMerchantReference: reference, status: 200 };
    } catch {
      return { orderNotificationType: 'IPNCHANGE', orderTrackingId: trackingId, orderMerchantReference: reference, status: 500 };
    }
  }
}
