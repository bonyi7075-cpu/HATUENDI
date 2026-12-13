import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const prisma = { $queryRawUnsafe: jest.fn() };
  let controller: HealthController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new HealthController(prisma as never);
  });

  it('returns process health without querying dependencies', () => {
    const response = controller.getHealth();
    expect(response.status).toBe('ok');
    expect(response.service).toBe('hatuendi-api');
    expect(Number.isNaN(Date.parse(response.timestamp))).toBe(false);
    expect(response.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(prisma.$queryRawUnsafe).not.toHaveBeenCalled();
  });

  it('reports readiness when PostgreSQL responds', async () => {
    prisma.$queryRawUnsafe.mockResolvedValueOnce([{ '?column?': 1 }]);
    await expect(controller.getReadiness()).resolves.toEqual({
      status: 'ready',
      dependencies: { database: 'ok' },
    });
  });

  it('fails readiness when PostgreSQL is unavailable', async () => {
    prisma.$queryRawUnsafe.mockRejectedValueOnce(new Error('connection refused'));
    const error = await controller.getReadiness().catch((value: unknown) => value);
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as ServiceUnavailableException).getStatus()).toBe(503);
    expect((error as ServiceUnavailableException).getResponse()).toEqual({
      status: 'not_ready',
      dependencies: { database: 'unavailable' },
    });
  });
});
