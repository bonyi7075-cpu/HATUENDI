import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OrganisationsModule } from '../organisations/organisations.module';
import { EventsController } from './events.controller';
import { EventsAdminController } from './events-admin.controller';
import { EventsService } from './events.service';
@Module({imports:[AuthModule,OrganisationsModule],controllers:[EventsController,EventsAdminController],providers:[EventsService]})
export class EventsModule {}