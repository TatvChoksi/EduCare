import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

export function isSmtpConfigured() {
  return Boolean(
    env.SMTP_HOST &&
      env.SMTP_USER &&
      env.SMTP_PASS &&
      env.SMTP_HOST !== 'smtp.example.com' &&
      env.SMTP_USER !== 'your_email@gmail.com' &&
      env.SMTP_USER !== 'your_smtp_user' &&
      env.SMTP_PASS !== 'your_app_password' &&
      env.SMTP_PASS !== 'your_smtp_password'
  );
}

export function getEmailStatus() {
  const configured = isSmtpConfigured();
  return {
    configured,
    host: configured ? env.SMTP_HOST : null,
    mode: configured ? 'smtp' : 'dev_fallback'
  };
}

function getTransporter() {
  if (transporter) return transporter;
  if (isSmtpConfigured()) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT || 587,
      secure: (env.SMTP_PORT || 587) === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
      }
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (env.NODE_ENV !== 'test') {
      console.log(`[EduCare Email Dev Fallback] To: ${to} | Subject: ${subject} | ${text || ''}`);
    }
    return { delivered: false, devFallback: true };
  }

  try {
    const info = await mailer.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html
    });
    return { delivered: true, devFallback: false, messageId: info.messageId };
  } catch (error) {
    console.error('[EduCare Email SMTP Error]:', error.message);
    if (env.NODE_ENV === 'production') {
      throw error;
    }
    return { delivered: false, devFallback: true, error: error.message };
  }
}

export async function sendOTPEmail(email, name, otp) {
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#090B18; padding:32px; color:#F8FAFC;">
      <div style="max-width:480px; margin:0 auto; background:#101426; border:1px solid rgba(255,255,255,0.1); border-radius:16px; padding:28px;">
        <h2 style="margin:0 0 8px; color:#A78BFA; font-size:22px;">EduCare Verification</h2>
        <p style="margin:0 0 18px; color:#A1A1B5; font-size:14px;">Hi <strong style="color:#F8FAFC;">${name}</strong>, use the 6-digit code below to verify your email address.</p>
        <div style="background:#090B18; border:1px solid #8B5CF6; border-radius:12px; padding:18px; text-align:center; letter-spacing:8px; font-size:30px; font-weight:700; color:#38BDF8;">
          ${otp}
        </div>
        <p style="margin:18px 0 0; color:#71758C; font-size:12px;">This OTP expires in 15 minutes. If you did not request this code, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: `${otp} is your EduCare verification code`,
    text: `Hi ${name}, your EduCare verification OTP is ${otp}. It expires in 15 minutes.`,
    html
  });
}

export async function sendPasswordResetEmail(email, name, resetToken) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`;
  return sendEmail({
    to: email,
    subject: 'Reset your EduCare password',
    text: `Hi ${name}, reset your password using this link: ${resetUrl}`,
    html: `<p>Hi <strong>${name}</strong>,</p><p>Click <a href="${resetUrl}">here</a> to reset your EduCare password. This link expires in 30 minutes.</p>`
  });
}
