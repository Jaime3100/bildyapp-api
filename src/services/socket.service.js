import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { User } from '../models/User.js';

let ioInstance = null;

export const initializeSocket = (io) => {
  ioInstance = io;

  io.use(async (socket, next) => {
    try {
      const tokenFromAuth = socket.handshake.auth?.token;
      const tokenFromHeader = socket.handshake.headers.authorization?.replace('Bearer ', '');
      const token = tokenFromAuth ?? tokenFromHeader;

      if (!token) return next(new Error('Falta token JWT'));

      const payload = jwt.verify(token, config.jwt.accessSecret);
      const user = await User.findOne({ _id: payload.sub, deleted: false });

      if (!user?.company) return next(new Error('Usuario sin compañía'));

      socket.user = user;
      socket.companyRoom = user.company.toString();
      socket.join(socket.companyRoom);
      next();
    } catch (_error) {
      next(new Error('Token WebSocket inválido'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[socket] conectado user=${socket.user._id} company=${socket.companyRoom}`);

    socket.on('disconnect', () => {
      console.log(`[socket] desconectado user=${socket.user._id}`);
    });
  });

  return io;
};

export const emitToCompany = (companyId, event, payload = {}) => {
  if (!ioInstance || !companyId) return;
  ioInstance.to(companyId.toString()).emit(event, payload);
};

export const closeSocket = async () => {
  if (!ioInstance) return;
  await new Promise((resolve) => ioInstance.close(resolve));
  ioInstance = null;
};
