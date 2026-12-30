import { applyDecorators, CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

export type Role = 'admin' | 'editor' | 'viewer';
export const ROLES: Role[] = ['admin', 'editor', 'viewer'];

const PUBLIC = 'isPublic';
const ADMIN_ONLY = 'adminOnly';
const ANY_ROLE = 'anyRole';

/** No sign-in needed. */
export const Public = () => applyDecorators(SetMetadata(PUBLIC, true));
/** Only the admin role. */
export const AdminOnly = () => applyDecorators(SetMetadata(ADMIN_ONLY, true));
/** A write that every role may do, such as changing their own password. */
export const AnyRole = () => applyDecorators(SetMetadata(ANY_ROLE, true));

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }
  canActivate(context: ExecutionContext) {
    return this.reflector.get(PUBLIC, context.getHandler()) || super.canActivate(context);
  }
}

/** Viewers may only read. Runs after JwtAuthGuard, so routes are closed by default. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext) {
    const flag = (key: string) => this.reflector.get(key, context.getHandler());
    if (flag(PUBLIC)) return true;
    const { method, user } = context.switchToHttp().getRequest();
    if (flag(ADMIN_ONLY) && user.role !== 'admin') throw new ForbiddenException('Only admins can do this');
    const canWrite = user.role === 'admin' || user.role === 'editor';
    if (method !== 'GET' && !canWrite && !flag(ANY_ROLE)) throw new ForbiddenException('Your account can view records but not change them');
    return true;
  }
}
