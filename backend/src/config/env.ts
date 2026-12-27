import dotenv from 'dotenv';
dotenv.config();

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
};

const parseTrustProxy = (value: string | undefined): boolean | number | string => {
  if (value === undefined || value.trim() === '') {
    return false;
  }
  const normalized = value.trim().toLowerCase();
  if (['true', 'yes', 'on'].includes(normalized)) return true;
  if (['false', 'no', 'off'].includes(normalized)) return false;
  if (/^\d+$/.test(normalized)) return Number(normalized);
  return value.trim();
};

const parsedSmtpPort = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587', 10);
const smtpPort = Number.isFinite(parsedSmtpPort) ? parsedSmtpPort : 587;
const nodeEnv = process.env.NODE_ENV || 'development';

export const ENV = {
  NODE_ENV: nodeEnv,
  PORT: parseInt(process.env.PORT || '5000', 10),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  TRUST_PROXY: parseTrustProxy(process.env.TRUST_PROXY),
  MONGODB_URI: process.env.MONGODB_URI || '',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || '',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || '',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || '',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  SEED_DEMO_DATA: parseBoolean(process.env.SEED_DEMO_DATA, nodeEnv === 'development'),
  SMTP_HOST: process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com',
  SMTP_PORT: smtpPort,
  SMTP_SECURE: (process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
  SMTP_USER: process.env.SMTP_USER || process.env.EMAIL_USER || '',
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || process.env.EMAIL_PASSWORD || '',
  EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME || 'FitnessTracker',
  EMAIL_FROM_ADDRESS: process.env.EMAIL_FROM_ADDRESS || process.env.SMTP_USER || process.env.EMAIL_FROM || '',
  UPLOAD_DIRECTORY: process.env.UPLOAD_DIRECTORY || 'uploads',
};

const MIN_SECRET_LENGTH = 32;
const EXPIRES_PATTERN = /^(\d+(ms|s|m|h|d|w|y)?)$/i;

/**
 * Fails fast when security-critical configuration is missing or unsafe.
 * Called during server startup; tests provide their own ephemeral values.
 */
export function validateEnv(): void {
  const requiredKeys = [
    'MONGODB_URI',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_ACCESS_EXPIRES_IN',
    'JWT_REFRESH_EXPIRES_IN',
    'ADMIN_EMAIL',
    'ADMIN_PASSWORD',
  ] as const;

  const missing = requiredKeys.filter((key) => String(ENV[key] || '').trim() === '');
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Configure them in backend/.env before starting the server.`
    );
  }

  if (ENV.JWT_ACCESS_SECRET.length < MIN_SECRET_LENGTH) {
    throw new Error(`JWT_ACCESS_SECRET must be at least ${MIN_SECRET_LENGTH} characters long.`);
  }

  if (ENV.JWT_REFRESH_SECRET.length < MIN_SECRET_LENGTH) {
    throw new Error(`JWT_REFRESH_SECRET must be at least ${MIN_SECRET_LENGTH} characters long.`);
  }

  if (ENV.JWT_ACCESS_SECRET === ENV.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different values.');
  }

  if (!EXPIRES_PATTERN.test(ENV.JWT_ACCESS_EXPIRES_IN.trim())) {
    throw new Error('JWT_ACCESS_EXPIRES_IN must be a valid duration such as 15m, 1h, or 7d.');
  }

  if (!EXPIRES_PATTERN.test(ENV.JWT_REFRESH_EXPIRES_IN.trim())) {
    throw new Error('JWT_REFRESH_EXPIRES_IN must be a valid duration such as 7d or 30d.');
  }

  if (!Number.isInteger(ENV.PORT) || ENV.PORT < 1 || ENV.PORT > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  if (!/^mongodb(\+srv)?:\/\//.test(ENV.MONGODB_URI)) {
    throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://.');
  }

  let clientUrl: URL;
  try {
    clientUrl = new URL(ENV.CLIENT_URL);
  } catch {
    throw new Error('CLIENT_URL must be a valid absolute URL, for example https://app.example.com.');
  }
  if (!['http:', 'https:'].includes(clientUrl.protocol)) {
    throw new Error('CLIENT_URL must use http or https.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ENV.ADMIN_EMAIL)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  if (ENV.NODE_ENV === 'production') {
    if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(clientUrl.hostname)) {
      throw new Error('CLIENT_URL must not point at localhost in production.');
    }
    if (ENV.SEED_DEMO_DATA) {
      throw new Error('SEED_DEMO_DATA must be false in production; demo accounts use known credentials.');
    }
    if (ENV.ADMIN_PASSWORD.length < 12) {
      throw new Error('ADMIN_PASSWORD must be at least 12 characters in production.');
    }
  }
}
