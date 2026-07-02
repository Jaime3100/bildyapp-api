import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export const authenticate = async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(AppError.unauthorized('Falta la cabecera Authorization con Bearer token'));
  }

  const token = authHeader.split(' ')[1];
  const payload = jwt.verify(token, config.jwt.accessSecret);
  const user = await User.findOne({ _id: payload.sub, deleted: false });

  if (!user) {
    return next(AppError.unauthorized('El usuario del token no existe o está eliminado'));
  }

  req.user = user;
  req.auth = payload;
  next();
};
