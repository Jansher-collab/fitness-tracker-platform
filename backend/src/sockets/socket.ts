import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { corsOptions } from '../config/cors';
import { verifyAccessToken } from '../utils/token';
import { logger } from '../utils/logger';
import { isDatabaseReady } from '../database/mongodb';
import { UsersModel } from '../modules/users/models/users.model';

let activeServer: SocketIOServer | null = null;

function tokenFromHandshake(socket: Socket): string | null {
  const authToken =
    (typeof socket.handshake.auth?.token === 'string' && socket.handshake.auth.token) ||
    (typeof socket.handshake.headers.authorization === 'string' &&
      socket.handshake.headers.authorization.replace(/^Bearer\s+/i, ''));
  return authToken || null;
}

async function authorizeSocket(socket: Socket): Promise<void> {
  const authToken = tokenFromHandshake(socket);
  if (!authToken) {
    logger.warn('[Socket.IO] Rejected unauthenticated connection');
    socket.disconnect(true);
    return;
  }

  let payload = verifyAccessToken(authToken);

  // Mirror the HTTP auth middleware: a valid JWT is not enough once the
  // account has been suspended, unverified or stripped of accreditation.
  if (isDatabaseReady()) {
    const account = await UsersModel.findById(payload.userId)
      .select('role status trainerStatus isEmailVerified email')
      .lean()
      .exec();

    if (!account) {
      logger.warn('[Socket.IO] Rejected token for a missing account');
      socket.disconnect(true);
      return;
    }

    const status = String(account.status || 'active').trim().toLowerCase();
    if (status !== '' && status !== 'active') {
      logger.warn('[Socket.IO] Rejected connection for an inactive account');
      socket.disconnect(true);
      return;
    }
    if (account.role === 'user' && !account.isEmailVerified) {
      logger.warn('[Socket.IO] Rejected connection for an unverified account');
      socket.disconnect(true);
      return;
    }
    if (account.role === 'trainer' && account.trainerStatus !== 'approved') {
      logger.warn('[Socket.IO] Rejected connection for an unapproved trainer');
      socket.disconnect(true);
      return;
    }

    payload = {
      ...payload,
      role: account.role as any,
      email: account.email || payload.email,
      isEmailVerified: Boolean(account.isEmailVerified),
    };
  }

  const room = `user:${payload.userId}`;
  socket.data.userId = payload.userId;
  socket.data.role = payload.role;
  socket.join(room);

  // Clients may rejoin only their own authenticated room.
  socket.on('join_room', (requestedRoom: string) => {
    if (requestedRoom === room) socket.join(room);
  });

  socket.on('disconnect', () => {
    logger.info(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
}

export function initializeSockets(server: HttpServer): SocketIOServer {
  const io = new SocketIOServer(server, {
    cors: corsOptions,
  });
  activeServer = io;

  io.on('connection', (socket) => {
    void authorizeSocket(socket).catch((error) => {
      logger.warn(
        `[Socket.IO] Rejected connection with invalid authentication: ${
          (error as Error)?.name || 'unknown'
        }`
      );
      socket.disconnect(true);
    });
  });

  return io;
}

export function emitToUser(userId: string | undefined | null, event: string, payload: unknown): void {
  if (!userId || !activeServer) return;
  activeServer.to(`user:${userId}`).emit(event, payload);
}
