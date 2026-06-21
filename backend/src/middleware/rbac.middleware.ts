import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { Forbidden, Unauthorized } from '../utils/errors';

/** Restricts a route to the given roles. Must run after `authenticate`. */
export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(Unauthorized());
      return;
    }
    if (roles.length > 0 && !roles.includes(req.user.role)) {
      next(Forbidden('You do not have permission to perform this action'));
      return;
    }
    next();
  };
}

export const isAdmin = authorize(Role.ADMIN);
export const isStaff = authorize(Role.ADMIN, Role.STAFF);
