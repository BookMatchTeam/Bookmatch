import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { CsrfCheckFailedException } from './csrf-check-failed.exception.js';

/**
 * As escritas de empréstimo e chat exigem Origin presente. A lista de origens
 * permitidas e o header do cliente continuam a cargo do CsrfGuard global.
 */
export class RequireOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
    }>();
    if (
      typeof request.headers.origin !== 'string' ||
      request.headers.origin === ''
    ) {
      throw new CsrfCheckFailedException();
    }
    return true;
  }
}
