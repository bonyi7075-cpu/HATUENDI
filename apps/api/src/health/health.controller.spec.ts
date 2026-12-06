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
    await expect(controller.getReadiness()).rejects.toMatchObject({
      status: 503,
      response: {
        status: 'not_ready',
        dependencies: { database: 'unavailable' },
      },
    });
  });
});
