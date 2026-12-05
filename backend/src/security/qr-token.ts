import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export function createTicketToken(ticketId: string, secret: string): string {
  if (secret.length < 32) throw new Error('QR signing secret must contain at least 32 characters');
  const signature = createHmac('sha256', secret).update(ticketId).digest('hex');
  return ticketId + '.' + signature;
}

export function hashTicketToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function verifyTicketToken(token: string, secret: string): string | null {
  if (secret.length < 32) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expected = createHmac('sha256', secret).update(parts[0]).digest('hex');
  const provided = Buffer.from(parts[1]);
  const expectedBuffer = Buffer.from(expected);
  if (provided.length !== expectedBuffer.length || !timingSafeEqual(provided, expectedBuffer)) return null;
  return parts[0];
}
