import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { EventsModule } from './events/events.module';
import { OrganisationsModule } from './organisations/organisations.module';
import { PaymentsModule } from './payments/payments.module';
import { GatesModule } from './gates/gates.module';
import { TicketingModule } from './ticketing/ticketing.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'staging', 'production').default('development'),
        PORT: Joi.number().port().default(4000),
        CORS_ORIGINS: Joi.string().default('http://localhost:3000'),
        HATUENDI_ADMIN_USER_IDS: Joi.string().default(''),
        DATABASE_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required(),
        JWT_ACCESS_SECRET: Joi.string().min(32).required(),
        APP_BASE_URL: Joi.string().uri().default('http://localhost:3000'),
        EMAIL_PROVIDER: Joi.string().valid('console', 'resend').default('console'),
        FLW_SECRET_KEY: Joi.string().optional(),
        FLW_WEBHOOK_SECRET_HASH: Joi.string().optional(),
        FLW_REDIRECT_URL: Joi.string().uri().optional(),
        RESEND_API_KEY: Joi.string().when('EMAIL_PROVIDER', {
          is: 'resend',
          then: Joi.required(),
          otherwise: Joi.optional(),
        }),
        EMAIL_FROM: Joi.string().when('EMAIL_PROVIDER', {
          is: 'resend',
          then: Joi.required(),
          otherwise: Joi.optional(),
        }),
      }).unknown(true),
    }),
    PrismaModule,
    AuthModule,
    OrganisationsModule,
    EventsModule,
    TicketingModule,
    PaymentsModule,
    GatesModule,
    HealthModule,
  ],
})
export class AppModule {}
