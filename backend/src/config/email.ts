import nodemailer from 'nodemailer';
import { ENV } from './env';

export const mailTransporter = nodemailer.createTransport({
  host: ENV.SMTP_HOST,
  port: ENV.SMTP_PORT,
  secure: ENV.SMTP_SECURE,
  requireTLS: !ENV.SMTP_SECURE,
  auth: {
    user: ENV.SMTP_USER,
    pass: ENV.SMTP_PASSWORD,
  },
  tls: {
    minVersion: 'TLSv1.2',
  },
});
