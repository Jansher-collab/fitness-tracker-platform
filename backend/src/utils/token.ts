import jwt, { SignOptions } from 'jsonwebtoken';
import { JWT_CONFIG } from '../config/jwt';
import { JwtPayload, RefreshTokenPayload } from '../types/common.types';

const accessExpiresIn = JWT_CONFIG.accessExpiresIn as SignOptions['expiresIn'];
const refreshExpiresIn = JWT_CONFIG.refreshExpiresIn as SignOptions['expiresIn'];

export function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_CONFIG.accessSecret, {
    algorithm: 'HS256',
    expiresIn: accessExpiresIn,
  });
}

export function generateRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, JWT_CONFIG.refreshSecret, {
    algorithm: 'HS256',
    expiresIn: refreshExpiresIn,
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_CONFIG.accessSecret, {
    algorithms: ['HS256'],
  }) as JwtPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, JWT_CONFIG.refreshSecret, {
    algorithms: ['HS256'],
  }) as RefreshTokenPayload;
}

export function getTokenExpiry(token: string): number | null {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string' || typeof decoded.exp !== 'number') {
    return null;
  }
  return decoded.exp * 1000;
}
