import { AppError } from '../utils/AppError.js';

export const authorizeRoles = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(AppError.unauthorized('Debes iniciar sesión'));
  }

  if (!roles.includes(req.user.role)) {
    return next(AppError.forbidden('No tienes permisos para realizar esta acción'));
  }

  next();
};
