import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { HttpErrorsFilter } from './common/http-errors.filter.js';
import { DatabaseModule } from './database/database.module.js';
import { SetupService } from './database/seed/setup.service.js';
import { AccessGuard } from './features/auth/access.js';
import { AuthController } from './features/auth/auth.controller.js';
import { AuthService } from './features/auth/auth.service.js';
import { SessionsService } from './features/auth/sessions.service.js';
import { CatalogAdminController, MenuController } from './features/catalog/catalog.controller.js';
import { CatalogService } from './features/catalog/catalog.service.js';
import { MenuService } from './features/catalog/menu.service.js';
import { CustomersController } from './features/customers/customers.controller.js';
import { DashboardController } from './features/dashboard/dashboard.controller.js';
import { DashboardService } from './features/dashboard/dashboard.service.js';
import { EventsAdminController, EventsController } from './features/events/events.controller.js';
import { EventsService } from './features/events/events.service.js';
import { Housekeeping } from './features/housekeeping.js';
import { MediaController } from './features/media/media.controller.js';
import { MediaService } from './features/media/media.service.js';
import { Ledger } from './features/movements/ledger.js';
import { MovementsController } from './features/movements/movements.controller.js';
import { MovementsService } from './features/movements/movements.service.js';
import { OffersController } from './features/offers/offers.controller.js';
import { OffersService } from './features/offers/offers.service.js';
import { BasketService } from './features/orders/basket.service.js';
import { CheckoutService } from './features/orders/checkout.service.js';
import { CustomRequestsService } from './features/orders/custom-requests.service.js';
import { CheckoutController, OrdersAdminController } from './features/orders/orders.controller.js';
import { OrdersService } from './features/orders/orders.service.js';
import { ReviewsController } from './features/reviews/reviews.controller.js';
import { ReviewsService } from './features/reviews/reviews.service.js';
import { SettingsController } from './features/settings/settings.controller.js';
import { SettingsService } from './features/settings/settings.service.js';
import { StorefrontCache } from './features/settings/storefront-cache.js';
import { TeamController } from './features/team/team.controller.js';
import { TeamService } from './features/team/team.service.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [
    DatabaseModule,
    ScheduleModule.forRoot(),
    // Limits are set route by route; this default only matters where the guard is used without one.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [
    HealthController,
    SettingsController,
    MenuController,
    CatalogAdminController,
    OffersController,
    CheckoutController,
    OrdersAdminController,
    EventsController,
    EventsAdminController,
    ReviewsController,
    AuthController,
    TeamController,
    CustomersController,
    MovementsController,
    MediaController,
    DashboardController,
  ],
  providers: [
    { provide: APP_FILTER, useClass: HttpErrorsFilter },
    { provide: APP_GUARD, useClass: AccessGuard },
    SetupService,
    Housekeeping,
    SettingsService,
    StorefrontCache,
    Ledger,
    MovementsService,
    CatalogService,
    MenuService,
    OffersService,
    BasketService,
    CheckoutService,
    CustomRequestsService,
    OrdersService,
    EventsService,
    ReviewsService,
    SessionsService,
    AuthService,
    TeamService,
    MediaService,
    DashboardService,
  ],
})
export class AppModule {}
