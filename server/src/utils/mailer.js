import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

function isSmtpConfigured() {
  return (
    Boolean(env.smtp.host) &&
    Boolean(env.smtp.user) &&
    Boolean(env.smtp.pass) &&
    env.smtp.user !== 'your_smtp_user' &&
    env.smtp.pass !== 'your_smtp_password'
  );
}

/**
 * Sends a password reset email via Nodemailer SMTP when configured.
 * In development without real SMTP credentials, logs a safe non-secret notice.
 */
export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (!isSmtpConfigured()) {
    if (env.nodeEnv !== 'production') {
      console.info(
        `[Mailer Dev Notice] SMTP not configured. Password reset requested for ${to}.`
      );
    }
    return { delivered: false, devMode: true };
  }

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  await transporter.sendMail({
    from: `"Aurelia Store" <${env.smtp.user}>`,
    to,
    subject: 'Reset Your Aurelia Account Password',
    html: `
      <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click the button below within 15 minutes:</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color:#6b7280;font-size:12px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true, devMode: false };
}
