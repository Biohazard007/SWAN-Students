import { Module } from '@nestjs/common';
import { AdminsService } from './admins.service';
import { AdminsController } from './admins.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Admin } from './entities/admin.entity';
import { ResponseUtility } from '../utility/response.utility';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([Admin]),
    PassportModule.register({
      defaultStrategy: 'jwt',
      property: 'user',
      session: false,
    }),
    // Async, because .env is not loaded yet when this file is imported.
    JwtModule.registerAsync({
      useFactory: () => ({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: (process.env.JWT_EXPIRY || '12h') as any } }),
    }),
  ],
  controllers: [AdminsController],
  providers: [AdminsService, JwtStrategy, ResponseUtility],
  exports: [PassportModule, JwtModule]
})
export class AdminsModule { }
