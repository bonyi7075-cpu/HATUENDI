import { Body, Controller, Headers, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, AuthGuard } from '../auth/auth.guard';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { PaymentsService } from './payments.service';
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}
  @Post('orders/:orderId/payments')
  @UseGuards(AuthGuard)
  initiate(@Param('orderId') orderId: string, @Body() dto: InitiatePaymentDto, @Req() request: AuthenticatedRequest) {
    const id = request.user?.id;
    if (typeof id !== 'string') throw new Error('Authenticated user context missing');
    return this.payments.initiate(id, orderId, dto);
  }
  @Post('payments/webhooks/daraja')
  daraja(@Body() body: Record<string, any>) { return this.payments.handleDarajaCallback(body); }
  @Post('payments/webhooks/flutterwave')
  flutterwave(@Headers('verif-hash') signature: string | undefined, @Body() body: Record<string, any>) {
    return this.payments.handleFlutterwaveWebhook(signature, body);
  }
}
