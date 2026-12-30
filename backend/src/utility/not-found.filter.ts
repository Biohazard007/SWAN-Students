import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { EntityNotFoundError } from 'typeorm';

/** findOneOrFail would otherwise surface as a 500. */
@Catch(EntityNotFoundError)
export class NotFoundFilter implements ExceptionFilter {
  catch(_error: EntityNotFoundError, host: ArgumentsHost) {
    host.switchToHttp().getResponse().status(404).json({ statusCode: 404, message: 'Record not found', error: 'Not Found' });
  }
}
