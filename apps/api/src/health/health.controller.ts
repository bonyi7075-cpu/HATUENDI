import { Controller, Get } from '@nestjs/common';

interface HealthResponse {
  status: 'ok';
  service: 'hatuendi-api';
  timestamp: string;
  uptimeSeconds: number;
}

@Controller('health')
export class HealthController {
  @Get()
  getHealth(): HealthResponse {
    return {status:'ok',service:'hatuendi-api',timestamp:new Date().toISOString(),uptimeSeconds:Math.floor(process.uptime())};
  }
}
