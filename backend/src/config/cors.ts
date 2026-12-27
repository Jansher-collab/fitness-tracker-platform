import { CorsOptions } from 'cors';
import { ENV } from './env';

const developmentOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

// Localhost browser origins are development conveniences only. Production
// accepts exactly the configured client origin so a deployed API cannot be
// called from arbitrary local or staging frontends.
const allowedOrigins = Array.from(
  new Set([
    ENV.CLIENT_URL,
    ...(ENV.NODE_ENV === 'production' ? [] : developmentOrigins),
  ].filter(Boolean))
);

export const corsOptions: CorsOptions = {
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  maxAge: 86400,
};
