import { ZodError } from 'zod';
import { loggerService } from '../services/logger.service.js';
import { AppError } from '../utils/AppError.js';

const formatZodErrors = (error) => error.errors.map((issue) => ({
  path: issue.path.join('.'),
  message: issue.message
}));

export const notFoundHandler = (req, _res, next) => {
  next(AppError.notFound(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = async (error, req, res, _next) => {
  let normalizedError = error;

  if (error instanceof ZodError) {
    normalizedError = AppError.badRequest('Error de validación', formatZodErrors(error));
  }

  if (error?.name === 'CastError') {
    normalizedError = AppError.badRequest('Identificador no válido');
  }

  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? 'campo único';
    normalizedError = AppError.conflict(`Ya existe un registro con ese ${field}`);
  }

  if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
    normalizedError = AppError.unauthorized('Token inválido o expirado');
  }

  if (error?.code === 'LIMIT_FILE_SIZE') {
    normalizedError = AppError.badRequest('El archivo supera el tamaño máximo permitido');
  }

  const statusCode = normalizedError.statusCode ?? 500;

  if (statusCode >= 500) {
    loggerService.error('Error 5XX en petición HTTP', {
      method: req.method,
      path: req.originalUrl,
      message: normalizedError.message,
      stack: normalizedError.stack
    });
    await loggerService.notifyHttp5xx({ error: normalizedError, req });
  }

  const response = {
    success: false,
    error: {
      code: normalizedError.code ?? 'INTERNAL_ERROR',
      message: normalizedError.message ?? 'Error interno del servidor'
    }
  };

  if (normalizedError.details) {
    response.error.details = normalizedError.details;
  }

  if (process.env.NODE_ENV === 'development') {
    response.error.stack = normalizedError.stack;
  }

  res.status(statusCode).json(response);
};
