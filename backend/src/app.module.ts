import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsModule } from './admins/admins.module';
import { AuditModule } from './audit/audit.module';
import { JwtAuthGuard, Public, RolesGuard } from './auth/access';
import { PhotosModule } from './photos/photos.module';
import { ReportCardsModule } from './report-cards/report-cards.module';
import { SponsorModule } from './sponsor/sponsor.module';
import { StudentsModule } from './students/students.module';

function validateEnv(env: Record<string, any>) {
  // Vercel's TiDB integration sets its own names and always needs TLS.
  if (env.TIDB_HOST) {
    env = { ...env, DB_HOST: env.TIDB_HOST, DB_PORT: env.TIDB_PORT, DB_USER: env.TIDB_USER, DB_PASS: env.TIDB_PASSWORD, DB_NAME: env.TIDB_DATABASE, DB_SSL: 'true' };
    Object.assign(process.env, env);
  }
  const missing = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'].filter((key) => !env[key]);
  if (missing.length) throw new Error(`Set these in .env before starting: ${missing.join(', ')}`);
  if (String(env.JWT_SECRET).length < 32) throw new Error('JWT_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32');
  return env;
}

@Controller('health')
export class HealthController {
  @Get()
  @Public()
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ validate: validateEnv }),
    // Per address. An office shares one, and a page of students loads 25 photos.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 3000 }]),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'mysql',
        host: process.env.DB_HOST,
        port: +(process.env.DB_PORT || 3306),
        username: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME,
        charset: 'utf8mb4',
        ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
        // Sync rewrites live tables to match the code, so schema changes go through database/*.sql.
        synchronize: process.env.DB_SYNC === 'true',
        autoLoadEntities: true,
      }),
    }),
    AuditModule,
    AdminsModule,
    StudentsModule,
    ReportCardsModule,
    PhotosModule,
    SponsorModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
