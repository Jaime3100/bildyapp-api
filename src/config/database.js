import mongoose from 'mongoose';
import { config } from './index.js';

mongoose.set('strictQuery', true);

export const connectDatabase = async (uri = config.mongodbUri) => {
  if (!uri) {
    throw new Error('No se ha configurado MONGODB_URI');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export const getDatabaseStatus = () => (
  mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
);
