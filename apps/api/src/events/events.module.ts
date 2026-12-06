import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PlatformAdminGuard } from '../organisations/platform-admin.guard';
import { EventAdminController } from './event-admin.controller';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [AuthModule],
  controllers: [EventsController, EventAdminController],
  providers: [EventsService, PlatformAdminGuard],
})
export class EventsModule {}
