import { Injectable, Logger } from '@nestjs/common';

export interface SendOtpOptions {
  toPhone: string; // e.g. "+923001234567"
  code: string;
  expiresInSeconds: number;
}

export interface SendOtpResult {
  delivered: boolean;
  channel: 'twilio_whatsapp' | 'console_mock';
  messageSid?: string;
  error?: string;
}

@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);

  private get twilioAccountSid(): string | undefined {
    return process.env.TWILIO_ACCOUNT_SID;
  }

  private get twilioAuthToken(): string | undefined {
    return process.env.TWILIO_AUTH_TOKEN;
  }

  private get twilioFromWhatsApp(): string {
    return process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
  }

  async sendWhatsAppOtp(options: SendOtpOptions): Promise<SendOtpResult> {
    const { toPhone, code, expiresInSeconds } = options;
    const bodyMessage = `Your Banking verification code is: *${code}*.\nIt expires in ${Math.round(expiresInSeconds / 60)} minutes.\nNever share this code with anyone.`;

    // 1. If Twilio credentials exist, attempt Twilio WhatsApp Sandbox
    if (this.twilioAccountSid && this.twilioAuthToken) {
      try {
        const url = `https://api.twilio.com/2010-04-01/Accounts/${this.twilioAccountSid}/Messages.json`;
        const toWhatsApp = `whatsapp:${toPhone}`;
        
        const params = new URLSearchParams();
        params.append('From', this.twilioFromWhatsApp);
        params.append('To', toWhatsApp);
        params.append('Body', bodyMessage);

        const authHeader = Buffer.from(`${this.twilioAccountSid}:${this.twilioAuthToken}`).toString('base64');
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });

        const data = (await response.json()) as any;
        if (response.ok && data.sid) {
          this.logger.log(`[Twilio WhatsApp] OTP sent to ${toPhone}. SID: ${data.sid}`);
          return {
            delivered: true,
            channel: 'twilio_whatsapp',
            messageSid: data.sid,
          };
        } else {
          this.logger.warn(`[Twilio WhatsApp Failed] ${data.message || JSON.stringify(data)}. Falling back to console.`);
        }
      } catch (err: any) {
        this.logger.error(`[Twilio WhatsApp Exception] ${err.message}. Falling back to console.`);
      }
    }

    // 2. Fallback: Console Mock for Free Local Development & Learning
    const border = '═'.repeat(48);
    this.logger.log(
      `\n╔${border}╗\n` +
      `║ 📲 [WHATSAPP OTP SIMULATOR - FREE DEV MODE]     ║\n` +
      `║ Recipient: ${toPhone.padEnd(35)}║\n` +
      `║ OTP Code : ${code.padEnd(35)}║\n` +
      `║ Validity : ${`${expiresInSeconds}s`.padEnd(35)}║\n` +
      `║ Note: Set TWILIO_ACCOUNT_SID & AUTH_TOKEN for  ║\n` +
      `║       real WhatsApp Sandbox delivery.          ║\n` +
      `╚${border}╝`
    );

    return {
      delivered: true,
      channel: 'console_mock',
    };
  }
}
