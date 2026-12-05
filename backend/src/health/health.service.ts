import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getStatus(): {
    status: string;
    timestamp: string;
    uptimeSeconds: number;
  } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}
