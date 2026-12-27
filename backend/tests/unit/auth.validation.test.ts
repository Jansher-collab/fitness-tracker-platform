import {
  registerSchema,
  loginSchema,
  trainerLoginSchema,
  adminLoginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../../src/modules/auth/validators/auth.validation';

describe('Auth Validation Schemas Suite', () => {
  describe('registerSchema', () => {
    const validData = {
      fullName: 'John Doe',
      email: 'john.doe@test.local',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      gender: 'male' as const,
      fitnessLevel: 'intermediate' as const,
      fitnessGoals: ['strength_training'],
      termsConsent: true as const,
      privacyConsent: true as const,
    };

    it('should validate complete valid registration data', () => {
      const result = registerSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject invalid email format', () => {
      const result = registerSchema.safeParse({ ...validData, email: 'invalid-email' });
      expect(result.success).toBe(false);
    });

    it('should reject password without uppercase/lowercase/number', () => {
      const result = registerSchema.safeParse({
        ...validData,
        password: 'weakpassword',
        confirmPassword: 'weakpassword',
      });
      expect(result.success).toBe(false);
    });

    it('should reject mismatched passwords', () => {
      const result = registerSchema.safeParse({
        ...validData,
        confirmPassword: 'DifferentPassword123!',
      });
      expect(result.success).toBe(false);
    });

    it('should reject when terms consent is not true', () => {
      const result = registerSchema.safeParse({
        ...validData,
        termsConsent: false,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('should validate valid email and password', () => {
      const result = loginSchema.safeParse({
        email: 'user@test.local',
        password: 'Password123!',
        rememberMe: true,
      });
      expect(result.success).toBe(true);
    });

    it('should reject missing password', () => {
      const result = loginSchema.safeParse({
        email: 'user@test.local',
        password: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('adminLoginSchema and trainerLoginSchema', () => {
    it('should validate valid admin login payload', () => {
      const result = adminLoginSchema.safeParse({
        email: 'admin@fitness.local',
        password: 'AdminPassword123!',
      });
      expect(result.success).toBe(true);
    });

    it('should validate valid trainer login payload', () => {
      const result = trainerLoginSchema.safeParse({
        email: 'trainer@fitness.local',
        password: 'TrainerPassword123!',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('forgotPasswordSchema and resetPasswordSchema', () => {
    it('should validate valid forgot password payload', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'user@test.local' });
      expect(result.success).toBe(true);
    });

    it('should validate valid reset password payload with matching passwords', () => {
      const result = resetPasswordSchema.safeParse({
        token: 'token12345',
        newPassword: 'NewSecurePassword123!',
        confirmPassword: 'NewSecurePassword123!',
      });
      expect(result.success).toBe(true);
    });

    it('should reject reset password payload with mismatched passwords', () => {
      const result = resetPasswordSchema.safeParse({
        token: 'token12345',
        newPassword: 'NewSecurePassword123!',
        confirmPassword: 'NotMatching123!',
      });
      expect(result.success).toBe(false);
    });
  });
});
