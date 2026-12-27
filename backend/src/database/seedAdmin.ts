import { UsersModel } from '../modules/users/models/users.model';
import { ENV } from '../config/env';
import { hashPassword } from '../utils/password';
import { logger } from '../utils/logger';

export async function seedAdminUser(): Promise<void> {
  try {
    if (!ENV.ADMIN_EMAIL.trim() || !ENV.ADMIN_PASSWORD) {
      throw new Error(
        'ADMIN_EMAIL and ADMIN_PASSWORD must be configured before provisioning the administrator account.'
      );
    }

    const existingAdmin = await UsersModel.findOne({ role: 'admin' });
    if (!existingAdmin) {
      const hashedPassword = await hashPassword(ENV.ADMIN_PASSWORD);
      await UsersModel.create({
        fullName: 'System Administrator',
        name: 'Admin',
        email: ENV.ADMIN_EMAIL.toLowerCase().trim(),
        password: hashedPassword,
        role: 'admin',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
        status: 'active',
      });
      logger.info(`[Admin Provisioning] Single authorized admin account created: ${ENV.ADMIN_EMAIL}`);
    } else {
      logger.info(`[Admin Provisioning] Authorized admin account verified: ${existingAdmin.email}`);
    }
  } catch (error) {
    logger.error('[Admin Provisioning] Failed to seed admin user:', error);
    throw error;
  }
}
