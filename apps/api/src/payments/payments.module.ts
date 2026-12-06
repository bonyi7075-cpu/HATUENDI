import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GateController } from './gate.controller';
import { PaymentsController } from './payments.controller';
import { GateController } from './gate.controller';
import { PaymentsService } from './payments.service';
import { PesapalClient } from './pesapal.client';
import { PesapalWebhookController } from './pesapal-webhook.controller';
import { LedgerService } from '../finance/ledger.service';

@Module({
  imports: [AuthModule],
  controllers: [PaymentsController, PesapalWebhookController, GateController],
  providers: [PaymentsService, PesapalClient, LedgerService],
})
export class PaymentsModule {}
