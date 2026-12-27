import mongoose from 'mongoose';
import os from 'os';
import { ENV } from '../config/env';
import { logger } from '../utils/logger';

export type DatabaseStatus =
  | 'connected'
  | 'connecting'
  | 'disconnecting'
  | 'disconnected'
  | 'unknown';

let connectionListenersRegistered = false;

function registerConnectionListeners(): void {
  if (connectionListenersRegistered) {
    return;
  }
  connectionListenersRegistered = true;

  mongoose.connection.on('connected', () => {
    logger.info('[Database] MongoDB connection established');
  });

  mongoose.connection.on('reconnected', () => {
    logger.info('[Database] MongoDB connection re-established');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('[Database] MongoDB connection lost');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('[Database] MongoDB connection error:', error);
  });
}

export function getDatabaseStatus(): DatabaseStatus {
  switch (mongoose.connection.readyState) {
    case 0:
      return 'disconnected';
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'unknown';
  }
}

export function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<void> {
  registerConnectionListeners();

  const serverSelectionTimeoutMS = Number(
    process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS || 10000
  );

  await mongoose.connect(ENV.MONGODB_URI, {
    runtimeAdapters: { os },
    serverSelectionTimeoutMS: Number.isFinite(serverSelectionTimeoutMS)
      ? serverSelectionTimeoutMS
      : 10000,
  } as any);
  logger.info('[Database] MongoDB connected successfully');
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
  logger.info('[Database] MongoDB disconnected');
}
