import { hashPassword, comparePassword } from '../../src/utils/password';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  getTokenExpiry,
} from '../../src/utils/token';
import { JwtPayload, RefreshTokenPayload } from '../../src/types/common.types';

describe('Auth Utilities Suite', () => {
  describe('Password Hashing & Verification', () => {
    it('should securely hash passwords with bcrypt', async () => {
      const plain = 'SecurePassword123!';
      const hash = await hashPassword(plain);
      expect(hash).toBeDefined();
      expect(hash).not.toBe(plain);
      expect(hash.startsWith('$2')).toBe(true);
    });

    it('should correctly verify matching password', async () => {
      const plain = 'SecurePassword123!';
      const hash = await hashPassword(plain);
      const isMatch = await comparePassword(plain, hash);
      expect(isMatch).toBe(true);
    });

    it('should reject non-matching password', async () => {
      const plain = 'SecurePassword123!';
      const hash = await hashPassword(plain);
      const isMatch = await comparePassword('WrongPassword!', hash);
      expect(isMatch).toBe(false);
    });
  });

  describe('JWT Token Generation & Verification', () => {
    const payload: JwtPayload = {
      userId: '60d0fe4f5311236168a109ca',
      email: 'user@test.local',
      role: 'user',
    };

    it('should generate valid access token and refresh token', () => {
      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken({ ...payload, jti: 'refresh-jti-1' });

      expect(accessToken).toBeDefined();
      expect(typeof accessToken).toBe('string');
      expect(refreshToken).toBeDefined();
      expect(typeof refreshToken).toBe('string');
    });

    it('should verify and decode valid access token', () => {
      const accessToken = generateAccessToken(payload);
      const decoded = verifyAccessToken(accessToken);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });

    it('should verify and decode a refresh token including its jti', () => {
      const refreshPayload: RefreshTokenPayload = { ...payload, jti: 'refresh-jti-2' };
      const refreshToken = generateRefreshToken(refreshPayload);
      const decoded = verifyRefreshToken(refreshToken);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.jti).toBe('refresh-jti-2');
    });

    it('should reject a refresh token signed with the access secret', () => {
      const accessToken = generateAccessToken(payload);
      expect(() => verifyRefreshToken(accessToken)).toThrow();
    });

    it('should expose a future expiry timestamp', () => {
      const refreshToken = generateRefreshToken({ ...payload, jti: 'refresh-jti-3' });
      const expiresAt = getTokenExpiry(refreshToken);

      expect(typeof expiresAt).toBe('number');
      expect(expiresAt as number).toBeGreaterThan(Date.now());
    });

    it('should throw error when verifying invalid token', () => {
      expect(() => {
        verifyAccessToken('invalid.token.signature');
      }).toThrow();
    });
  });
});
