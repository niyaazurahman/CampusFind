import nodemailer from 'nodemailer';

export interface EmailResult {
  success: boolean;
  providerConfigured: boolean;
  message?: string;
  verificationUrl?: string;
  token?: string;
  error?: string;
}

class EmailService {
  private isConfigured(): boolean {
    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    const hasResend = Boolean(process.env.RESEND_API_KEY);
    return hasSmtp || hasResend;
  }

  private getBaseUrl(origin?: string): string {
    const configuredUrl = process.env.APP_URL || origin || 'http://localhost:3000';
    try {
      const url = new URL(configuredUrl);
      if (
        process.env.NODE_ENV === 'production' &&
        url.protocol !== 'https:' &&
        url.hostname !== 'localhost'
      ) {
        throw new Error('APP_URL must use HTTPS in production.');
      }
      return url.origin;
    } catch {
      throw new Error('APP_URL is invalid.');
    }
  }

  private getTransporter() {
    if (!process.env.SMTP_HOST) return null;

    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;

    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * Send account email verification link with time-limited token
   */
  public async sendVerificationEmail(params: {
    to: string;
    name: string;
    token: string;
    origin?: string;
  }): Promise<EmailResult> {
    const { to, name, token, origin } = params;

    const cleanBase = this.getBaseUrl(origin);
    const verificationUrl = `${cleanBase}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;

    const fromAddress = process.env.EMAIL_FROM || 'CampusFind Safety Desk <noreply@campusfind.edu>';

    // If no real email provider is configured in the environment
    if (!this.isConfigured()) {
      console.log('----------------------------------------------------');
      console.log('[CampusFind EmailService] NOTICE: No external email provider configured.');
      console.log(`[CampusFind EmailService] Verification recipient: ${to}`);
      console.log(`[CampusFind EmailService] Single-use Token: ${token}`);
      console.log(`[CampusFind EmailService] Verification URL: ${verificationUrl}`);
      console.log('[CampusFind EmailService] Configure SMTP_HOST & SMTP_USER in .env to deliver real emails.');
      console.log('----------------------------------------------------');

      return {
        success: true,
        providerConfigured: false,
        message: 'No external SMTP provider configured in environment variables (SMTP_HOST/RESEND_API_KEY). Direct verification link generated.',
        verificationUrl,
        token,
      };
    }

    try {
      // 1. Check Resend API
      if (process.env.RESEND_API_KEY) {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [to],
            subject: 'CampusFind – Verify your campus email address',
            html: this.renderVerificationHtml(name, verificationUrl, token),
            text: `Hello ${name},\n\nPlease verify your campus email address to activate your CampusFind account.\n\nClick here: ${verificationUrl}\n\nThis verification link expires in 24 hours.\n\nCampus Safety & Property Division`,
          }),
        });

        if (!response.ok) {
          const errData = await response.text();
          throw new Error(`Resend API delivery failed: ${errData}`);
        }

        return {
          success: true,
          providerConfigured: true,
          message: `Verification email delivered to ${to}`,
          verificationUrl,
        };
      }

      // 2. SMTP Transporter
      const transporter = this.getTransporter();
      if (!transporter) {
        throw new Error('SMTP transporter could not be initialized.');
      }

      await transporter.sendMail({
        from: fromAddress,
        to,
        subject: 'CampusFind – Verify your campus email address',
        html: this.renderVerificationHtml(name, verificationUrl, token),
        text: `Hello ${name},\n\nPlease verify your campus email address to activate your CampusFind account.\n\nClick here: ${verificationUrl}\n\nToken: ${token}\nThis link expires in 24 hours.\n\nCampus Safety & Property Division`,
      });

      return {
        success: true,
        providerConfigured: true,
        message: `Verification email delivered to ${to}`,
        verificationUrl,
      };
    } catch (err: any) {
      console.error('[CampusFind EmailService] Failed to send email:', err);
      return {
        success: false,
        providerConfigured: true,
        message: err.message || 'Failed to dispatch email via configured provider.',
        error: err.message || 'Failed to dispatch email via configured provider.',
        verificationUrl,
        token,
      };
    }
  }

  /**
   * Send a password reset token with a short lifetime.
   */
  public async sendPasswordResetEmail(params: {
    to: string;
    name: string;
    token: string;
    origin?: string;
  }): Promise<EmailResult> {
    const { to, name, token, origin } = params;
    const cleanBase = this.getBaseUrl(origin);
    const resetUrl = `${cleanBase}/?view=forgot-password&token=${encodeURIComponent(token)}`;
    const fromAddress = process.env.EMAIL_FROM || 'CampusFind Safety Desk <noreply@campusfind.edu>';

    if (!this.isConfigured()) {
      console.log('----------------------------------------------------');
      console.log('[CampusFind EmailService] NOTICE: No external email provider configured.');
      console.log(`[CampusFind EmailService] Password reset recipient: ${to}`);
      console.log(`[CampusFind EmailService] Reset Token: ${token}`);
      console.log(`[CampusFind EmailService] Reset URL: ${resetUrl}`);
      console.log('[CampusFind EmailService] Configure SMTP_HOST & SMTP_USER or RESEND_API_KEY for delivery.');
      console.log('----------------------------------------------------');

      return {
        success: true,
        providerConfigured: false,
        message: 'No external email provider configured. Local demo reset token generated.',
        token,
      };
    }

    try {
      if (process.env.RESEND_API_KEY) {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [to],
            subject: 'CampusFind – Password reset request',
            html: this.renderPasswordResetHtml(name, resetUrl, token),
            text: `Hello ${name},\n\nA password reset was requested for your CampusFind account.\n\nUse this reset token: ${token}\n\nThis token expires in 30 minutes and can only be used once.\n\nIf you did not request this reset, ignore this message.\n\nCampus Safety & Property Division`,
          }),
        });

        if (!response.ok) {
          throw new Error(`Resend API delivery failed: ${await response.text()}`);
        }

        return {
          success: true,
          providerConfigured: true,
          message: `Password reset email delivered to ${to}`,
        };
      }

      const transporter = this.getTransporter();
      if (!transporter) {
        throw new Error('SMTP transporter could not be initialized.');
      }

      await transporter.sendMail({
        from: fromAddress,
        to,
        subject: 'CampusFind – Password reset request',
        html: this.renderPasswordResetHtml(name, resetUrl, token),
        text: `Hello ${name},\n\nA password reset was requested for your CampusFind account.\n\nUse this reset token: ${token}\n\nThis token expires in 30 minutes and can only be used once.\n\nIf you did not request this reset, ignore this message.\n\nCampus Safety & Property Division`,
      });

      return {
        success: true,
        providerConfigured: true,
        message: `Password reset email delivered to ${to}`,
      };
    } catch (err: any) {
      console.error('[CampusFind EmailService] Failed to send password reset email:', err);
      return {
        success: false,
        providerConfigured: true,
        message: err.message || 'Failed to dispatch password reset email.',
        error: err.message || 'Failed to dispatch password reset email.',
      };
    }
  }

  private renderVerificationHtml(name: string, verificationUrl: string, token: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify Your CampusFind Account</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
          <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
            <div style="background-color: #047857; padding: 28px 32px; text-align: left;">
              <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">
                CampusFind
              </h1>
              <p style="color: #a7f3d0; margin: 4px 0 0 0; font-size: 13px;">
                University Lost & Found Campus Safety Center
              </p>
            </div>
            
            <div style="padding: 32px;">
              <h2 style="font-size: 20px; font-weight: 600; color: #0f172a; margin-top: 0;">
                Verify Your Email Address
              </h2>
              <p style="font-size: 15px; line-height: 1.6; color: #475569;">
                Hello <strong>${name}</strong>,
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #475569;">
                Thank you for joining CampusFind. To safeguard our campus community, access reports, and manage lost and found property, please verify your email address below:
              </p>

              <div style="text-align: center; margin: 32px 0;">
                <a href="${verificationUrl}" style="display: inline-block; background-color: #047857; color: #ffffff; font-size: 15px; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 12px; box-shadow: 0 2px 4px rgba(4, 120, 87, 0.2);">
                  Verify Email Address
                </a>
              </div>

              <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; padding: 16px; margin-top: 24px;">
                <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">
                  Alternative Verification Link
                </p>
                <p style="margin: 0; font-size: 12px; word-break: break-all; color: #047857;">
                  <a href="${verificationUrl}" style="color: #047857; text-decoration: underline;">${verificationUrl}</a>
                </p>
              </div>

              <p style="font-size: 13px; line-height: 1.5; color: #64748b; margin-top: 24px;">
                <strong>Security Notice:</strong> This single-use link will expire in 24 hours. If you did not register for an account on CampusFind, please ignore this email.
              </p>
            </div>

            <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center; font-size: 12px; color: #94a3b8;">
              <p style="margin: 0;">
                Campus Safety & Lost Property Center • Student Union Hall
              </p>
              <p style="margin: 4px 0 0 0;">
                For assistance, contact safety@campus.edu or call (555) 019-2834.
              </p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private renderPasswordResetHtml(name: string, resetUrl: string, token: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>CampusFind Password Reset</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: Arial, sans-serif; color: #1e293b;">
          <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0;">
            <h1 style="color: #047857; margin-top: 0;">CampusFind Password Reset</h1>
            <p>Hello <strong>${name}</strong>,</p>
            <p>A password reset was requested for your CampusFind account. Use the token below in the recovery form:</p>
            <p style="font-family: monospace; font-size: 18px; letter-spacing: 1px; background: #f8fafc; border: 1px dashed #cbd5e1; padding: 16px; word-break: break-all;">${token}</p>
            <p>This token expires in 30 minutes and can only be used once.</p>
            <p>If you did not request this reset, ignore this message.</p>
          </div>
        </body>
      </html>
    `;
  }
}

export const emailService = new EmailService();
