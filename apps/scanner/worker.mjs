import net from 'node:net';

const apiBase = (process.env.API_BASE_URL || '').replace(/\/$/, '');
const scannerSecret = process.env.DOCUMENT_SCANNER_WEBHOOK_SECRET || '';
const clamdHost = process.env.CLAMD_HOST || 'clamav';
const clamdPort = Number(process.env.CLAMD_PORT || 3310);
const pollMs = Math.max(5000, Number(process.env.POLL_INTERVAL_MS || 30000));
const maxFileBytes = 10 * 1024 * 1024;

if (!apiBase || scannerSecret.length < 32) {
  throw new Error('API_BASE_URL and a 32+ character DOCUMENT_SCANNER_WEBHOOK_SECRET are required.');
}

async function scanWithClamd(bytes) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: clamdHost, port: clamdPort });
    let response = Buffer.alloc(0);
    let settled = false;
    const finish = (error, infected) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error); else resolve(infected);
    };
    socket.setTimeout(120000);
    socket.on('timeout', () => finish(new Error('ClamAV scan timed out.')));
    socket.on('error', error => finish(error));
    socket.on('data', chunk => { response = Buffer.concat([response, chunk]); });
    socket.on('end', () => {
      const result = response.toString('utf8');
      if (result.includes('FOUND')) return finish(null, true);
      if (result.includes('OK')) return finish(null, false);
      return finish(new Error('ClamAV returned an unrecognised scan response.'));
    });
    socket.on('connect', () => {
      socket.write(Buffer.from('zINSTREAM\0'));
      const chunkSize = 64 * 1024;
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        const chunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
        const length = Buffer.alloc(4);
        length.writeUInt32BE(chunk.length, 0);
        socket.write(length);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
      socket.end();
    });
  });
}

async function getManifest() {
  const response = await fetch(`${apiBase}/internal/verification-documents/pending-scan`, {
    headers: { 'x-hatuendi-scanner-secret': scannerSecret },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Scanner manifest request failed: HTTP ${response.status}`);
  return response.json();
}

async function reportResult(verificationId, status) {
  const response = await fetch(`${apiBase}/internal/verification-documents/${encodeURIComponent(verificationId)}/scan-result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hatuendi-scanner-secret': scannerSecret },
    body: JSON.stringify({ status }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Unable to report scan result: HTTP ${response.status}`);
}

async function scanSubmission(submission) {
  let infected = false;
  if (!Array.isArray(submission.documents) || submission.documents.length === 0) {
    throw new Error('Verification submission contains no documents.');
  }
  for (const document of submission.documents) {
    const response = await fetch(document.downloadUrl, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('Unable to retrieve private verification document for scanning.');
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length < 1 || bytes.length > maxFileBytes) throw new Error('Document size is outside the allowed scan range.');
    if (await scanWithClamd(bytes)) infected = true;
  }
  await reportResult(submission.verificationId, infected ? 'INFECTED' : 'CLEAN');
  process.stdout.write(`Scanned verification submission ${submission.verificationId}: ${infected ? 'INFECTED' : 'CLEAN'}\n`);
}

let running = false;
async function poll() {
  if (running) return;
  running = true;
  try {
    const manifest = await getManifest();
    for (const submission of manifest) {
      try { await scanSubmission(submission); }
      catch (error) {
        process.stderr.write(`Verification scan failed for ${submission.verificationId}: ${error.message}\n`);
        // The API lease expires after ten minutes and the item will be retried.
      }
    }
  } catch (error) {
    process.stderr.write(`Scanner poll failed: ${error.message}\n`);
  } finally { running = false; }
}

process.stdout.write('HATUENDI verification scanner started.\n');
void poll();
const timer = setInterval(() => void poll(), pollMs);
timer.unref();
process.on('SIGTERM', () => { clearInterval(timer); process.exit(0); });
process.on('SIGINT', () => { clearInterval(timer); process.exit(0); });
