import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { OrganisationsModule } from './organisations/organisations.module';
import { EventsModule } from './events/events.module';
import { PaymentsModule } from './payments/payments.module';
import { FinanceModule } from './finance/finance.module';
import { OperationsModule } from './operations/operations.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'staging', 'production').default('development'),
        PORT: Joi.number().port().default(4000),
        CORS_ORIGINS: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.string().default('http://localhost:3000') }),
        HATUENDI_ADMIN_USER_IDS: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.string().min(1).required(), otherwise: Joi.string().default('') }),
        PESAPAL_ENV: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.string().valid('live').required(), otherwise: Joi.string().valid('sandbox', 'live').default('sandbox') }),
        PESAPAL_CONSUMER_KEY: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        PESAPAL_CONSUMER_SECRET: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        PESAPAL_IPN_ID: Joi.string().guid().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        PUBLIC_API_URL: Joi.string().uri().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        TICKET_QR_SECRET: Joi.string().min(32).when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.string().min(32).default('local-only-change-this-ticket-qr-secret') }),
        OBJECT_STORAGE_ENDPOINT: Joi.when('NODE_ENV', { is: 'production', then: Joi.string().uri({ scheme: ['https'] }).required(), otherwise: Joi.string().uri().optional() }),
        OBJECT_STORAGE_REGION: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        OBJECT_STORAGE_BUCKET: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        OBJECT_STORAGE_ACCESS_KEY: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        OBJECT_STORAGE_SECRET_KEY: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        OBJECT_STORAGE_SESSION_TOKEN: Joi.string().optional(),
        DOCUMENT_SCANNER_WEBHOOK_SECRET: Joi.string().min(32).when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
        DATABASE_URL: Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required(),
        JWT_ACCESS_SECRET: Joi.string().min(32).required(),
        APP_BASE_URL: Joi.string().uri().when('NODE_ENV', { is: 'production', then: Joi.required(), otherwise: Joi.string().uri().default('http://localhost:3000') }),
        EMAIL_PROVIDER: Joi.string().when('NODE_ENV', { is: 'production', then: Joi.string().valid('resend').required(), otherwise: Joi.string().valid('console', 'resend').default('console') }),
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
    PaymentsModule,
    FinanceModule,
    OperationsModule,
    HealthModule,
  ],
})
export class AppModule {}
