import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac } from 'node:crypto';

@Injectable()
export class PrivateObjectStorageService {
  constructor(private readonly config: ConfigService) {}

  createUploadUrl(key: string, contentType: string) {
    const url = this.presign('PUT', key, 300, contentType);
    return { uploadUrl: url, requiredHeaders: { 'Content-Type': contentType }, expiresInSeconds: 300 };
  }

  createReadUrl(key: string) {
    return { downloadUrl: this.presign('GET', key, 300), expiresInSeconds: 300 };
  }

  createScannerReadUrl(key: string) {
    return { downloadUrl: this.presign('GET', key, 1800), expiresInSeconds: 1800 };
  }

  async headObject(key: string): Promise<{ sizeBytes: number; contentType: string }> {
    const url = this.presign('HEAD', key, 60);
    const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new ServiceUnavailableException('Uploaded verification document could not be found in private storage.');
    return {
      sizeBytes: Number(response.headers.get('content-length') || 0),
      contentType: (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(),
    };
  }

  private presign(method: 'PUT' | 'GET' | 'HEAD', key: string, expires: number, contentType?: string) {
    const endpointValue = this.config.get<string>('OBJECT_STORAGE_ENDPOINT');
    const region = this.config.get<string>('OBJECT_STORAGE_REGION');
    const bucket = this.config.get<string>('OBJECT_STORAGE_BUCKET');
    const accessKey = this.config.get<string>('OBJECT_STORAGE_ACCESS_KEY');
    const secretKey = this.config.get<string>('OBJECT_STORAGE_SECRET_KEY');
    const sessionToken = this.config.get<string>('OBJECT_STORAGE_SESSION_TOKEN');
    if (!endpointValue || !region || !bucket || !accessKey || !secretKey) {
      throw new ServiceUnavailableException('Private document storage is not configured.');
    }
    const endpoint = new URL(endpointValue);
    if (this.config.get<string>('NODE_ENV', 'development') === 'production' && endpoint.protocol !== 'https:') {
      throw new ServiceUnavailableException('Private object storage must use HTTPS in production.');
    }
    const host = endpoint.host;
    const canonicalUri = `${endpoint.pathname.replace(/\/+$/, '')}/${this.encode(bucket)}/${key.split('/').map(part => this.encode(part)).join('/')}`;
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const scope = `${dateStamp}/${region}/s3/aws4_request`;
    const params: Array<[string, string]> = [
      ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
      ['X-Amz-Credential', `${accessKey}/${scope}`],
      ['X-Amz-Date', amzDate],
      ['X-Amz-Expires', String(expires)],
      ['X-Amz-SignedHeaders', contentType ? 'content-type;host' : 'host'],
    ];
    if (sessionToken) params.push(['X-Amz-Security-Token', sessionToken]);
    const canonicalQuery = params
      .map(([name, value]) => [this.encode(name), this.encode(value)] as const)
      .sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]))
      .map(([name, value]) => `${name}=${value}`).join('&');
    const canonicalHeaders = contentType ? `content-type:${contentType.trim().toLowerCase()}\nhost:${host}\n` : `host:${host}\n`;
    const signedHeaders = contentType ? 'content-type;host' : 'host';
    const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, 'UNSIGNED-PAYLOAD'].join('\n');
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, this.sha256(canonicalRequest)].join('\n');
    const dateKey = this.hmac(`AWS4${secretKey}`, dateStamp);
    const regionKey = this.hmac(dateKey, region);
    const serviceKey = this.hmac(regionKey, 's3');
    const signingKey = this.hmac(serviceKey, 'aws4_request');
    const signature = this.hmac(signingKey, stringToSign, 'hex') as string;
    return `${endpoint.protocol}//${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
  }

  private encode(value: string) {
    return encodeURIComponent(value).replace(/[!'()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  }
  private sha256(value: string) { return createHash('sha256').update(value).digest('hex'); }
  private hmac(key: string | Buffer, value: string, encoding?: 'hex') {
    const digest = createHmac('sha256', key).update(value).digest();
    return encoding === 'hex' ? digest.toString('hex') : digest;
  }
}
