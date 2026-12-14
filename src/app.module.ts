import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { OrdersModule } from './orders/orders.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { PromosModule } from './promos/promos.module';
import { SettingsModule } from './settings/settings.module';
import { SizesModule } from './sizes/sizes.module';
import { ThemesModule } from './themes/themes.module';
import { UploadsModule } from './uploads/uploads.module';
import { WishlistModule } from './wishlist/wishlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ThemesModule,
    SizesModule,
    ProductsModule,
    PromosModule,
    OrdersModule,
    WishlistModule,
    UploadsModule,
    SettingsModule,
    AdminModule,
  ],
})
export class AppModule {}
