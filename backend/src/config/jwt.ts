import { ENV } from './env';

export const JWT_CONFIG = {
  accessSecret: ENV.JWT_ACCESS_SECRET,
  refreshSecret: ENV.JWT_REFRESH_SECRET,
  accessExpiresIn: ENV.JWT_ACCESS_EXPIRES_IN,
  refreshExpiresIn: ENV.JWT_REFRESH_EXPIRES_IN,
};
