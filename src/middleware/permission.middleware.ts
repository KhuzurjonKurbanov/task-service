import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export const requirePermission = (...requiredPermissions: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const user = req.user;
console.log('userL ',user)
      if (!user) {
        throw new UnauthorizedError('Authentication required');
      }

      const hasPermission = requiredPermissions.some((permission) =>{
        return user.permissions.includes(permission) || user.permissions.includes('*:*')
      }
        
      );
console.log('hasper',hasPermission)
      if (!hasPermission) {
        throw new ForbiddenError(
          `Insufficient permissions. Required: ${requiredPermissions.join(' or ')}`
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const requireAnyRole = (...requiredRoles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const user = req.user;

      if (!user) {
        throw new UnauthorizedError('Authentication required');
      }

      const hasRole = requiredRoles.some((role) => user.roles.includes(role));

      if (!hasRole) {
        throw new ForbiddenError(
          `Insufficient role. Required: ${requiredRoles.join(' or ')}`
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const requireOwnership = (resourceUserIdGetter: (req: Request) => Promise<string>) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const user = req.user;

      if (!user) {
        throw new UnauthorizedError('Authentication required');
      }

      if (user.permissions.includes('*')) {
        return next();
      }

      const resourceUserId = await resourceUserIdGetter(req);

      if (resourceUserId !== user.id) {
        throw new ForbiddenError('You can only access your own resources');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
