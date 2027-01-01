import { getSmsProviderName, isProduction } from "./env";

export interface SmsSendResult {
  delivered: boolean;
  provider: string;
}

export interface SmsProvider {
  sendOtp(phone: string, code: string, purpose: "login" | "register"): Promise<SmsSendResult>;
}

const consoleSmsProvider: SmsProvider = {
  async sendOtp(phone, code, purpose) {
    if (!isProduction()) {
      console.info(`[SMS:console] OTP (${purpose}) for ${phone}: ${code}`);
    } else {
      console.warn(`[SMS:console] No real SMS provider configured. OTP generated for ${phone}.`);
    }
    return { delivered: true, provider: "console" };
  },
};

export function getSmsProvider(): SmsProvider {
  const name = getSmsProviderName();
  // Extension point: add "kavenegar" / "melipayamak" provider implementations here
  if (name === "console") {
    return consoleSmsProvider;
  }
  return consoleSmsProvider;
}
