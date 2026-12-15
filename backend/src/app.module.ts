import { Module } from '@nestjs/common';
import { LoansModule } from './loans/loans.module.js';
import { ChatModule } from './chat/chat.module.js';
import { TradesModule } from './trades/trades.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BooksModule } from './books/books.module.js';
import { AppConfigModule } from './config/app-config.module.js';
import { EmailModule } from './email/email.module.js';
import { HealthModule } from './health/health.module.js';
import { LocationsModule } from './locations/locations.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { SharedModule } from './shared/infra/shared.module.js';
import { StorageModule } from './storage/storage.module.js';

@Module({
  imports: [
    AppConfigModule,
    EmailModule,
    StorageModule,
    SharedModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    LocationsModule,
    BooksModule,
    ProfilesModule,
    LoansModule,
    TradesModule,
    ChatModule,
  ],
})
export class AppModule {}
