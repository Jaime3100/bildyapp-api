import http from 'node:http';
import { Server } from 'socket.io';
import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { config, validateConfig } from './config/index.js';
import { closeSocket, initializeSocket } from './services/socket.service.js';

validateConfig();

let server;
let io;

const shutdown = async (signal) => {
  console.log(`${signal} recibido. Cerrando BildyApp API...`);

  if (io) {
    await closeSocket();
  }

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await disconnectDatabase();
  process.exit(0);
};

try {
  await connectDatabase();
  console.log('Conectado a MongoDB');

  server = http.createServer(app);
  io = new Server(server, {
    cors: { origin: config.corsOrigin }
  });
  initializeSocket(io);

  server.listen(config.port, () => {
    console.log(`BildyApp API escuchando en ${config.appUrl}`);
    console.log(`Swagger disponible en ${config.appUrl}/api-docs`);
  });

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
} catch (error) {
  console.error('No se pudo iniciar la API:', error.message);
  process.exit(1);
}
