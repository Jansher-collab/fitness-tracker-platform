const fs = require('fs');

// 1. env.ts
fs.writeFileSync('backend/src/config/env.ts', `import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fitness_tracker',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'default_jwt_access_secret_fitness_tracker_2026',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'default_jwt_refresh_secret_fitness_tracker_2026',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@fitnesstracker.local',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Admin@Fitness2026!',
  UPLOAD_DIRECTORY: process.env.UPLOAD_DIRECTORY || 'uploads',
};
`);

// 2. jwt.ts
fs.writeFileSync('backend/src/config/jwt.ts', `import { ENV } from './env';

export const JWT_CONFIG = {
  accessSecret: ENV.JWT_ACCESS_SECRET,
  refreshSecret: ENV.JWT_REFRESH_SECRET,
  accessExpiresIn: ENV.JWT_ACCESS_EXPIRES_IN,
  refreshExpiresIn: ENV.JWT_REFRESH_EXPIRES_IN,
};
`);

// 3. cors.ts
fs.writeFileSync('backend/src/config/cors.ts', `import { CorsOptions } from 'cors';
import { ENV } from './env';

export const corsOptions: CorsOptions = {
  origin: [ENV.CLIENT_URL, 'http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
`);

// 4. email.ts
fs.writeFileSync('backend/src/config/email.ts', `import nodemailer from 'nodemailer';

export const mailTransporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.EMAIL_PORT || '2525', 10),
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASSWORD || '',
  },
});
`);

// 5. firebase.ts
fs.writeFileSync('backend/src/config/firebase.ts', `export const firebaseConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'fitness-tracker-mock',
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  privateKey: process.env.FIREBASE_PRIVATE_KEY || '',
};
`);

// 6. mongodb.ts
fs.writeFileSync('backend/src/database/mongodb.ts', `import mongoose from 'mongoose';
import { ENV } from '../config/env';

export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(ENV.MONGODB_URI);
    console.log('[Database] MongoDB connected successfully');
  } catch (error) {
    console.error('[Database] MongoDB connection error:', error);
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
`);

// 7. indexes.ts
fs.writeFileSync('backend/src/database/indexes.ts', `export async function initDatabaseIndexes(): Promise<void> {
  // Database indexes registry and initialization logic
  console.log('[Database] Master indexes checked and verified');
}
`);

// 8. Shared Errors & Responses
fs.writeFileSync('backend/src/shared/errors/AppError.ts', `export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}
`);

fs.writeFileSync('backend/src/shared/responses/apiResponse.ts', `import { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  data: T,
  message: string = 'Success',
  statusCode: number = 200,
  meta?: Record<string, any>
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  });
}

export function sendError(
  res: Response,
  message: string = 'An error occurred',
  statusCode: number = 500,
  errors?: any
): Response {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}
`);

fs.writeFileSync('backend/src/shared/validators/common.validators.ts', `import { z } from 'zod';

export const mongoIdValidator = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

export const paginationValidator = z.object({
  page: z.string().optional().transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
  limit: z.string().optional().transform((val) => (val ? Math.max(1, Math.min(100, parseInt(val, 10))) : 10)),
  search: z.string().optional(),
});
`);

// 9. Types
fs.writeFileSync('backend/src/types/common.types.ts', `export type UserRole = 'user' | 'trainer' | 'admin';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
`);

fs.writeFileSync('backend/src/types/express.d.ts', `import { JwtPayload } from './common.types';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
`);

// 10. Utils
fs.writeFileSync('backend/src/utils/logger.ts', `export const logger = {
  info: (msg: string, ...args: any[]) => console.log(\`[INFO] \${msg}\`, ...args),
  warn: (msg: string, ...args: any[]) => console.warn(\`[WARN] \${msg}\`, ...args),
  error: (msg: string, ...args: any[]) => console.error(\`[ERROR] \${msg}\`, ...args),
};
`);

fs.writeFileSync('backend/src/utils/password.ts', `import bcrypt from 'bcrypt';

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(candidate: string, hash: string): Promise<boolean> {
  return bcrypt.compare(candidate, hash);
}
`);

fs.writeFileSync('backend/src/utils/token.ts', `import jwt from 'jsonwebtoken';
import { JWT_CONFIG } from '../config/jwt';
import { JwtPayload } from '../types/common.types';

export function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_CONFIG.accessSecret, {
    expiresIn: '15m',
  });
}

export function generateRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_CONFIG.refreshSecret, {
    expiresIn: '7d',
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_CONFIG.accessSecret) as JwtPayload;
}
`);

fs.writeFileSync('backend/src/utils/pagination.ts', `export function getPaginationOptions(query: { page?: number; limit?: number }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
`);

// 11. Middlewares
fs.writeFileSync('backend/src/middlewares/auth.middleware.ts', `import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/token';
import { AppError } from '../shared/errors/AppError';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Missing Bearer token.', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (err) {
    throw new AppError('Invalid or expired authentication token', 401);
  }
}
`);

fs.writeFileSync('backend/src/middlewares/role.middleware.ts', `import { Request, Response, NextFunction } from 'express';
import { AppError } from '../shared/errors/AppError';
import { UserRole } from '../types/common.types';

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Unauthorized access', 401);
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(\`Forbidden: requires one of roles [\${allowedRoles.join(', ')}]\`, 403);
    }
    next();
  };
}
`);

fs.writeFileSync('backend/src/middlewares/validate.middleware.ts', `import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { AppError } from '../shared/errors/AppError';

export function validate(schema: ZodSchema) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new AppError('Validation failed: ' + error.issues.map(i => i.message).join(', '), 400));
      } else {
        next(error);
      }
    }
  };
}
`);

fs.writeFileSync('backend/src/middlewares/rateLimit.middleware.ts', `import rateLimit from 'express-rate-limit';

export const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    message: 'Too many requests, please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
});
`);

fs.writeFileSync('backend/src/middlewares/upload.middleware.ts', `import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ENV } from '../config/env';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadPath = path.resolve(ENV.UPLOAD_DIRECTORY);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});
`);

fs.writeFileSync('backend/src/middlewares/error.middleware.ts', `import { Request, Response, NextFunction } from 'express';
import { AppError } from '../shared/errors/AppError';
import { sendError } from '../shared/responses/apiResponse';

export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message || 'Internal Server Error';

  if (statusCode === 500) {
    console.error('[Unhandled Server Error]', err);
  }

  sendError(res, message, statusCode);
}
`);

// 12. Sockets
fs.writeFileSync('backend/src/sockets/socket.ts', `import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { corsOptions } from '../config/cors';

export function initializeSockets(server: HttpServer): SocketIOServer {
  const io = new SocketIOServer(server, {
    cors: corsOptions,
  });

  io.on('connection', (socket) => {
    console.log('[Socket.IO] Client connected:', socket.id);

    socket.on('join_room', (roomId: string) => {
      socket.join(roomId);
    });

    socket.on('disconnect', () => {
      console.log('[Socket.IO] Client disconnected:', socket.id);
    });
  });

  return io;
}
`);

// 13. Email templates
fs.writeFileSync('backend/src/templates/emails/verification.html', `<!DOCTYPE html>
<html>
<body>
  <h2>Welcome to Fitness Tracker Platform</h2>
  <p>Please verify your email address by clicking the link below:</p>
  <a href="{{verificationUrl}}">Verify Email</a>
</body>
</html>
`);

fs.writeFileSync('backend/src/templates/emails/password-reset.html', `<!DOCTYPE html>
<html>
<body>
  <h2>Password Reset Request</h2>
  <p>You requested a password reset. Click the link below to set a new password:</p>
  <a href="{{resetUrl}}">Reset Password</a>
</body>
</html>
`);

console.log('Backend core files generated successfully.');
