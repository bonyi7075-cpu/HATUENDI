import React, { useMemo } from 'react';
import { encodeTicketQrSvg } from '../site/qr';

export const TicketQr: React.FC<{ payload: string }> = ({ payload }) => {
  const source = useMemo(() => {
    try { return `data:image/svg+xml,${encodeURIComponent(encodeTicketQrSvg(payload))}`; }
    catch { return ''; }
  }, [payload]);
  if (!source) return <p className="text-xs text-muted">This ticket payload is too long for QR rendering. Use the manual gate payload below.</p>;
  return <img src={source} width="220" height="220" alt="Secure HATUENDI ticket QR code" className="mx-auto rounded-xl border border-line bg-white p-2" />;
};
