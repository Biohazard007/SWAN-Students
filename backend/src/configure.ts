import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { NotFoundFilter } from './utility/not-found.filter';

export function configure(app: NestExpressApplication) {
  app.use(helmet());
  // Behind nginx or cPanel, so sign-in limits count the visitor and not the proxy.
  if (process.env.TRUST_PROXY) app.set('trust proxy', +process.env.TRUST_PROXY);
  app.enableCors({ origin: (process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean) });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new NotFoundFilter());
}
