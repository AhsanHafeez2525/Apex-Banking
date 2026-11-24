import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CommonModule } from './common/common.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { DevicesModule } from './modules/devices/devices.module.js';
import { KycModule } from './modules/kyc/kyc.module.js';
import { MessagingModule } from './modules/messaging/messaging.module.js';
import { OnboardingModule } from './modules/onboarding/onboarding.module.js';
import { AccountsModule } from './modules/accounts/accounts.module.js';
import { StatementsModule } from './modules/statements/statements.module.js';
import { BeneficiariesModule } from './modules/beneficiaries/beneficiaries.module.js';
import { TransfersModule } from './modules/transfers/transfers.module.js';
import { BillsModule } from './modules/bills/bills.module.js';
import { CardsModule } from './modules/cards/cards.module.js';
import { InsightsModule } from './modules/insights/insights.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { SupportModule } from './modules/support/support.module.js';
import { AdminModule } from './modules/admin/admin.module.js';

@Module({
  imports: [
    CommonModule,
    MessagingModule,
    OnboardingModule,
    KycModule,
    DevicesModule,
    AuthModule,
    AccountsModule,
    StatementsModule,
    BeneficiariesModule,
    TransfersModule,
    BillsModule,
    CardsModule,
    InsightsModule,
    NotificationsModule,
    SupportModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
