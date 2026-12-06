import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type PesapalStatus = {
  status_code?: number;
  merchant_reference?: string;
  amount?: number;
  currency?: string;
  confirmation_code?: string;
  payment_method?: string;
  payment_status_description?: string;
};

@Injectable()
export class PesapalClient {
  constructor(private readonly config: ConfigService) {}

  private get baseUrl(): string {
    return this.config.get<string>('PESAPAL_ENV', 'sandbox') === 'live'
      ? 'https://pay.pesapal.com/v3'
      : 'https://cybqa.pesapal.com/pesapalv3';
  }

  private async token(): Promise<string> {
    const key = this.config.get<string>('PESAPAL_CONSUMER_KEY');
    const secret = this.config.get<string>('PESAPAL_CONSUMER_SECRET');
    if (!key || !secret) throw new ServiceUnavailableException('Pesapal is not configured.');
    const response = await fetch(`${this.baseUrl}/api/Auth/RequestToken`, {
      method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ consumer_key: key, consumer_secret: secret }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json() as { token?: string; message?: string; error?: { message?: string } };
    if (!response.ok || !data.token) throw new ServiceUnavailableException(data.error?.message || data.message || 'Unable to authenticate with Pesapal.');
    return data.token;
  }

  async submitOrder(input: {
    reference: string; currency: 'KES' | 'USD'; amountMinor: number; description: string;
    callbackUrl: string; email: string; phone?: string | null; firstName: string; lastName: string;
    ipnId: string; countryCode?: string;
  }): Promise<{ trackingId: string; redirectUrl: string }> {
    const token = await this.token();
    const response = await fetch(`${this.baseUrl}/api/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        id: input.reference,
        currency: input.currency,
        amount: Number((input.amountMinor / 100).toFixed(2)),
        description: input.description.slice(0, 100),
        callback_url: input.callbackUrl,
        notification_id: input.ipnId,
        redirect_mode: 'TOP_WINDOW',
        billing_address: {
          email_address: input.email,
          phone_number: input.phone || undefined,
          country_code: input.countryCode || 'KE',
          first_name: input.firstName,
          last_name: input.lastName,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json() as { order_tracking_id?: string; redirect_url?: string; error?: { message?: string }; message?: string };
    if (!response.ok || !data.order_tracking_id || !data.redirect_url) {
      throw new ServiceUnavailableException(data.error?.message || data.message || 'Pesapal could not create the checkout session.');
    }
    return { trackingId: data.order_tracking_id, redirectUrl: data.redirect_url };
  }

  async getStatus(trackingId: string): Promise<PesapalStatus> {
    const token = await this.token();
    const url = new URL(`${this.baseUrl}/api/Transactions/GetTransactionStatus`);
    url.searchParams.set('orderTrackingId', trackingId);
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12000),
    });
    const data = await response.json() as PesapalStatus & { error?: { message?: string } };
    if (!response.ok) throw new ServiceUnavailableException(data.error?.message || 'Unable to verify Pesapal transaction status.');
    return data;
  }
  async requestRefund(input: { confirmationCode: string; amountMinor: number; username: string; remarks: string }): Promise<{ status?: string; message?: string }> {
    const token = await this.token();
    const response = await fetch(`${this.baseUrl}/api/Transactions/RefundRequest`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        confirmation_code: input.confirmationCode,
        amount: (input.amountMinor / 100).toFixed(2),
        username: input.username,
        remarks: input.remarks.slice(0, 200),
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json() as { status?: string; message?: string; error?: { message?: string } };
    if (!response.ok || data.status !== '200') {
      throw new ServiceUnavailableException(data.error?.message || data.message || 'Pesapal rejected the refund request.');
    }
    return data;
  }

}
