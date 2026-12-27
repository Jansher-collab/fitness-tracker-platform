/* eslint-disable no-console */
require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });
const nodemailer = require('nodemailer');

function redact(value, secrets) {
  let safe = String(value || '');
  for (const secret of secrets) {
    if (secret) {
      safe = safe.split(secret).join('[redacted]');
    }
  }
  return safe;
}

async function main() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = (process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const user = (process.env.SMTP_USER || '').trim();
  const password = (process.env.SMTP_PASSWORD || '').trim();
  const fromName = process.env.EMAIL_FROM_NAME || 'FitnessTracker';
  const fromAddress = process.env.EMAIL_FROM_ADDRESS || user;
  const recipient = (process.argv[2] || user).trim();
  const secrets = [password, user];

  console.log('FitnessTracker SMTP verification');
  console.log(`  Host: ${host}:${port} (${secure ? 'TLS' : 'STARTTLS'})`);
  console.log(`  User: ${user ? redact(user, secrets) : '[not set]'}`);
  console.log(`  From: ${fromName} <${fromAddress ? redact(fromAddress, secrets) : '[not set]'}>`);
  console.log(`  Recipient: ${recipient ? redact(recipient, secrets) : '[not set]'}`);

  if (!user || !password) {
    console.error('\nSMTP_USER or SMTP_PASSWORD is missing.');
    console.error('Add your Gmail App Password to backend/.env as SMTP_PASSWORD, then re-run this command.');
    process.exitCode = 1;
    return;
  }

  if (!recipient) {
    console.error('\nNo recipient available. Pass one explicitly: npm run test:smtp -- you@example.com');
    process.exitCode = 1;
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    auth: { user, pass: password },
    tls: { minVersion: 'TLSv1.2' },
  });

  try {
    await transporter.verify();
    console.log('\nSMTP authentication and STARTTLS connection: OK');

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to: recipient,
      subject: 'FitnessTracker SMTP test',
      text: [
        'FitnessTracker SMTP test',
        '',
        'This message confirms that Gmail SMTP delivery is configured correctly.',
        'No account credentials or reset tokens are included in this test.',
      ].join('\n'),
      html: [
        '<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FFFFFF;color:#26332D;">',
        '<div style="padding:20px;background:#F4F8F6;border-bottom:1px solid #DDE7E2;text-align:center;color:#159B65;font-size:22px;font-weight:bold;">FitnessTracker</div>',
        '<div style="padding:24px 0;color:#4A5B53;font-size:14px;line-height:1.6;">',
        '<h1 style="color:#26332D;font-size:20px;">SMTP delivery is working</h1>',
        '<p>This message confirms that Gmail SMTP delivery is configured correctly.</p>',
        '<p>No account credentials or reset tokens are included in this test.</p>',
        '</div></div>',
      ].join(''),
    });

    console.log(`Test email accepted by Gmail. Message ID: ${info.messageId}`);
    console.log('Check the recipient inbox (and spam folder) to confirm real delivery.');
  } catch (error) {
    console.error(`\nSMTP verification/delivery failed: ${redact(error && error.message, secrets)}`);
    console.error('Use a Gmail App Password, not your regular Gmail account password.');
    process.exitCode = 1;
  } finally {
    transporter.close();
  }
}

main().catch((error) => {
  console.error(`Unexpected SMTP test failure: ${error && error.message}`);
  process.exitCode = 1;
});
