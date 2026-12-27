import { mailTransporter } from '../config/email';
import { ENV } from '../config/env';
import { logger } from './logger';
import {
  EmailTemplate,
  passwordChangedEmail,
  passwordResetConfirmationEmail,
  passwordResetEmail,
  trainerDecisionEmail,
  TrainerDecisionDetails,
  verificationEmail,
  welcomeEmail,
} from './emailTemplates';

export interface EmailDeliveryResult {
  sent: boolean;
  recipient: string;
  configurationRequired?: boolean;
  error?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(ENV.SMTP_HOST && ENV.SMTP_USER && ENV.SMTP_PASSWORD);
}

function safeErrorDetail(error: unknown): string {
  const raw = (error as Error)?.message || 'Unknown SMTP error';
  let safe = raw;
  for (const secret of [ENV.SMTP_PASSWORD, ENV.SMTP_USER]) {
    if (secret) {
      safe = safe.split(secret).join('[redacted]');
    }
  }
  return safe.slice(0, 300);
}

export async function sendEmail(
  recipient: string,
  subject: string,
  template: EmailTemplate
): Promise<EmailDeliveryResult> {
  if (!recipient) {
    return {
      sent: false,
      recipient: '',
      configurationRequired: true,
      error: 'Recipient email address is missing.',
    };
  }

  if (!isEmailConfigured()) {
    logger.warn('[Email] SMTP credentials are not configured. Email delivery skipped.');
    return {
      sent: false,
      recipient,
      configurationRequired: true,
      error: 'SMTP credentials are not configured on the server.',
    };
  }

  try {
    await mailTransporter.sendMail({
      from: `"${ENV.EMAIL_FROM_NAME}" <${ENV.EMAIL_FROM_ADDRESS}>`,
      to: recipient,
      subject,
      html: template.html,
      text: template.text,
    });
    logger.info('[Email] Message handed to SMTP transport successfully.');
    return { sent: true, recipient };
  } catch (error) {
    logger.warn(`[Email] SMTP delivery failed: ${safeErrorDetail(error)}`);
    return {
      sent: false,
      recipient,
      error: 'Email delivery is currently unavailable. Please check SMTP configuration.',
    };
  }
}

export function sendWelcomeEmail(
  email: string,
  name: string
): Promise<EmailDeliveryResult> {
  return sendEmail(
    email,
    'Welcome to FitnessTracker',
    welcomeEmail(name, `${ENV.CLIENT_URL}/user/dashboard`)
  );
}

export function sendVerificationEmail(
  email: string,
  name: string,
  token: string
): Promise<EmailDeliveryResult> {
  const verificationUrl = `${ENV.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail(
    email,
    'Verify your FitnessTracker account',
    verificationEmail(name, verificationUrl)
  );
}

export function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string
): Promise<EmailDeliveryResult> {
  const resetUrl = `${ENV.CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail(
    email,
    'Reset your FitnessTracker password',
    passwordResetEmail(name, resetUrl)
  );
}

export function sendPasswordResetConfirmationEmail(
  email: string,
  name: string
): Promise<EmailDeliveryResult> {
  return sendEmail(
    email,
    'Your FitnessTracker password was reset',
    passwordResetConfirmationEmail(name, `${ENV.CLIENT_URL}/login`)
  );
}

export function sendPasswordChangedEmail(
  email: string,
  name: string
): Promise<EmailDeliveryResult> {
  return sendEmail(
    email,
    'Your FitnessTracker password was changed',
    passwordChangedEmail(name, `${ENV.CLIENT_URL}/login`)
  );
}

export function sendTrainerApplicationEmail(
  email: string,
  params: TrainerDecisionDetails
): Promise<EmailDeliveryResult> {
  const subject =
    params.decision === 'approved'
      ? 'Your FitnessTracker Trainer Accreditation Is Approved'
      : params.decision === 'revoked'
      ? 'Update Regarding Your FitnessTracker Trainer Accreditation'
      : 'Update on Your FitnessTracker Trainer Application';

  return sendEmail(
    email,
    subject,
    trainerDecisionEmail({
      ...params,
      loginUrl: `${ENV.CLIENT_URL}/trainer/login`,
      supportUrl: `${ENV.CLIENT_URL}/contact`,
    })
  );
}
