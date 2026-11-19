import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { CustomersModule } from './modules/customers/customers.module';
import { KycModule } from './modules/kyc/kyc.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { LedgerModule } from './modules/ledger/ledger.module';
import { TransfersModule } from './modules/transfers/transfers.module';
import { BillsModule } from './modules/bills/bills.module';
import { CardsModule } from './modules/cards/cards.module';
import { BeneficiariesModule } from './modules/beneficiaries/beneficiaries.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SupportModule } from './modules/support/support.module';
import { InsightsModule } from './modules/insights/insights.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { QueueModule } from './infrastructure/queue/queue.module';

@Module({
  imports: [
    RedisModule,
    QueueModule,
    AuthModule,
    CustomersModule,
    KycModule,
    AccountsModule,
    LedgerModule,
    TransfersModule,
    BillsModule,
    CardsModule,
    BeneficiariesModule,
    NotificationsModule,
    SupportModule,
    InsightsModule,
  ],
})
export class AppModule {}
