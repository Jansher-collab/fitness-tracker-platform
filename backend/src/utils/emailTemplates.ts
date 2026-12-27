export const WEBSITE_NAME = 'FitnessTracker';

const EMERALD = '#159B65';
const CHARCOAL = '#26332D';
const MUTED = '#4A5B53';
const SAGE = '#F4F8F6';
const SAGE_BORDER = '#DDE7E2';
const WHITE = '#FFFFFF';

export interface EmailTemplate {
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(title: string, heading: string, paragraphs: string[], cta?: { label: string; url: string }, footerNote?: string): EmailTemplate {
  const safeTitle = escapeHtml(title);
  const safeHeading = escapeHtml(heading);
  const bodyRows = paragraphs.map((paragraph) => `
            <tr>
              <td style="padding: 0 0 16px 0; color: ${MUTED}; font-size: 14px; line-height: 1.65;">
                ${paragraph}
              </td>
            </tr>`).join('');

  const ctaBlock = cta
    ? `
            <tr>
              <td style="padding: 12px 0 8px 0; text-align: center;">
                <a href="${escapeHtml(cta.url)}" style="display: inline-block; background-color: ${EMERALD}; color: ${WHITE}; padding: 13px 28px; border-radius: 8px; font-family: Arial, Helvetica, sans-serif; font-size: 14px; font-weight: bold; text-decoration: none;">
                  ${escapeHtml(cta.label)}
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0 20px 0; color: ${MUTED}; font-size: 12px; line-height: 1.6; word-break: break-all;">
                If the button does not work, copy this link into your browser:<br/>
                <a href="${escapeHtml(cta.url)}" style="color: ${EMERALD};">${escapeHtml(cta.url)}</a>
              </td>
            </tr>`
    : '';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${safeTitle}</title>
    <style type="text/css">
      body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
      table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
      img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
      body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${WHITE} !important; }
      @media only screen and (max-width: 620px) {
        .ft-container { width: 100% !important; border-radius: 0 !important; }
        .ft-padding { padding-left: 20px !important; padding-right: 20px !important; }
        .ft-button { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: ${WHITE};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${WHITE};">
      <tr>
        <td align="center" style="padding: 24px 12px;">
          <table role="presentation" class="ft-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 600px; max-width: 600px; background-color: ${WHITE}; border: 1px solid ${SAGE_BORDER}; border-radius: 12px; overflow: hidden;">
            <tr>
              <td class="ft-padding" style="padding: 24px 32px; background-color: ${SAGE}; text-align: center; border-bottom: 1px solid ${SAGE_BORDER};">
                <div style="margin: 0; color: ${EMERALD}; font-family: Arial, Helvetica, sans-serif; font-size: 24px; font-weight: bold; letter-spacing: 0.3px;">${WEBSITE_NAME}</div>
                <div style="margin-top: 4px; color: ${MUTED}; font-family: Arial, Helvetica, sans-serif; font-size: 12px; letter-spacing: 0.6px;">Premium Wellness Platform</div>
              </td>
            </tr>
            <tr>
              <td class="ft-padding" style="padding: 32px;">
                <h1 style="margin: 0 0 18px 0; color: ${CHARCOAL}; font-family: Arial, Helvetica, sans-serif; font-size: 20px; line-height: 1.35;">${safeHeading}</h1>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  ${bodyRows}
                  ${ctaBlock}
                </table>
              </td>
            </tr>
            <tr>
              <td class="ft-padding" style="padding: 20px 32px; background-color: ${SAGE}; border-top: 1px solid ${SAGE_BORDER}; color: ${MUTED}; font-family: Arial, Helvetica, sans-serif; font-size: 12px; line-height: 1.6; text-align: center;">
                ${escapeHtml(footerNote || `${WEBSITE_NAME} · Consistent wellness, made simple.`)}<br/>
                This is an automated message from ${WEBSITE_NAME}. Please do not reply directly.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const toPlainText = (value: string): string =>
    value
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();

  const text = [
    `${WEBSITE_NAME} — ${title}`,
    '',
    toPlainText(heading),
    '',
    ...paragraphs.map(toPlainText),
    '',
    cta ? `${cta.label}: ${cta.url}` : '',
    '',
    footerNote || `${WEBSITE_NAME} · Consistent wellness, made simple.`,
    'This is an automated message from FitnessTracker. Please do not reply directly.',
  ].filter(Boolean).join('\n');

  return { html, text };
}

export function welcomeEmail(name: string, dashboardUrl: string): EmailTemplate {
  return layout(
    `Welcome to ${WEBSITE_NAME}`,
    `Welcome, ${name}`,
    [
      `Your ${WEBSITE_NAME} account is ready.`,
      'You can now set fitness goals, manage workouts, plan meals, track hydration and sleep, and review your progress from one calm workspace.',
    ],
    { label: 'Open Your Dashboard', url: dashboardUrl }
  );
}

export function verificationEmail(name: string, verificationUrl: string): EmailTemplate {
  return layout(
    `Verify your ${WEBSITE_NAME} account`,
    `Verify your email address`,
    [
      `Hello ${escapeHtml(name)}, please confirm your email address to finish activating your ${WEBSITE_NAME} account.`,
      'This link is valid for 24 hours. If you did not create an account, you can safely ignore this message.',
    ],
    { label: 'Verify Email Address', url: verificationUrl }
  );
}

export function passwordResetEmail(name: string, resetUrl: string): EmailTemplate {
  return layout(
    `Reset your ${WEBSITE_NAME} password`,
    `Reset your password`,
    [
      `Hello ${escapeHtml(name)}, we received a request to reset your ${WEBSITE_NAME} password.`,
      'This link is valid for one hour and can be used once. If you did not request a reset, you can safely ignore this message.',
    ],
    { label: 'Reset Password', url: resetUrl }
  );
}

export function passwordResetConfirmationEmail(name: string, loginUrl: string): EmailTemplate {
  return layout(
    `${WEBSITE_NAME} password reset confirmation`,
    `Your password has been reset`,
    [
      `Hello ${escapeHtml(name)}, your ${WEBSITE_NAME} password was reset successfully.`,
      'You can sign in with your new password. If this was not you, contact support immediately.',
    ],
    { label: 'Sign In', url: loginUrl },
    'FitnessTracker Account Security Notice'
  );
}

export function passwordChangedEmail(name: string, loginUrl: string): EmailTemplate {
  return layout(
    `${WEBSITE_NAME} password changed`,
    `Your password was changed`,
    [
      `Hello ${escapeHtml(name)}, your ${WEBSITE_NAME} account password was changed successfully from your account settings.`,
      'No further action is needed. If you did not make this change, contact support immediately.',
    ],
    { label: 'Review Your Account', url: loginUrl },
    'FitnessTracker Account Security Notice'
  );
}

export interface TrainerDecisionDetails {
  name: string;
  decision: 'approved' | 'rejected' | 'revoked';
  reason?: string;
  specialty?: string;
}

export interface TrainerDecisionParams extends TrainerDecisionDetails {
  loginUrl: string;
  supportUrl: string;
}

export function trainerDecisionEmail(params: TrainerDecisionParams): EmailTemplate {
  const approved = params.decision === 'approved';
  const heading = approved
    ? 'Trainer accreditation approved'
    : params.decision === 'revoked'
    ? 'Trainer accreditation status updated'
    : 'Trainer application decision';
  const paragraphs = approved
    ? [
        `Congratulations ${escapeHtml(params.name)}. Your ${params.specialty ? `(${escapeHtml(params.specialty)}) ` : ''}trainer application has been approved.`,
        'You can now sign in to the Trainer Portal to manage clients, coaching plans and sessions.',
      ]
    : [
        `Hello ${escapeHtml(params.name)}, thank you for applying to coach on ${WEBSITE_NAME}.`,
        `Your trainer status was set to ${params.decision === 'revoked' ? 'revoked / under review' : 'rejected'}.${params.reason ? ` Reviewer note: ${escapeHtml(params.reason)}` : ''}`,
        'If you believe this is a mistake, contact the accreditation team.',
      ];

  return layout(
    `${WEBSITE_NAME} trainer accreditation`,
    heading,
    paragraphs,
    approved
      ? { label: 'Sign In to Trainer Portal', url: params.loginUrl }
      : { label: 'Contact Accreditation Team', url: params.supportUrl },
    'FitnessTracker Trainer Accreditation Notice'
  );
}
