import { RefreshTokenModel } from '../../src/modules/auth/models/refresh-token.model';
import { authService } from '../../src/modules/auth/services/auth.service';
import { generateRefreshToken } from '../../src/utils/token';
import { logger } from '../../src/utils/logger';

const refreshToken = generateRefreshToken({
  userId: '507f1f77bcf86cd799439011',
  email: 'user@test.local',
  role: 'user',
  isEmailVerified: true,
  jti: 'test-jti',
});

describe('auth session revocation failures', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('propagates logout revocation failures as SESSION_REVOCATION_FAILED', async () => {
    jest.spyOn(logger, 'error').mockImplementation();
    jest.spyOn(RefreshTokenModel, 'updateOne').mockRejectedValueOnce(new Error('db down'));

    await expect(authService.logout(refreshToken)).rejects.toMatchObject({
      statusCode: 500,
      code: 'SESSION_REVOCATION_FAILED',
    });
  });

  it('returns success for logout without a refresh token', async () => {
    const updateSpy = jest.spyOn(RefreshTokenModel, 'updateOne');

    await expect(authService.logout()).resolves.toEqual({ message: 'Logged out successfully' });
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('propagates bulk session revocation failures', async () => {
    jest.spyOn(logger, 'error').mockImplementation();
    jest.spyOn(RefreshTokenModel, 'updateMany').mockRejectedValueOnce(new Error('db down'));

    await expect(
      (authService as unknown as { revokeAllUserSessions(id: string): Promise<void> })
        .revokeAllUserSessions('507f1f77bcf86cd799439011')
    ).rejects.toMatchObject({
      statusCode: 500,
      code: 'SESSION_REVOCATION_FAILED',
    });
  });
});
