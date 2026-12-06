import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TicketingController } from './ticketing.controller';
import { TicketingService } from './ticketing.service';
import { TicketReservationExpiryService } from './ticket-reservation-expiry.service';

@Module({
  imports: [AuthModule],
  controllers: [TicketingController],
  providers: [TicketingService, TicketReservationExpiryService],
})
export class TicketingModule {}
