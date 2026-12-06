import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;
  beforeEach(() => { controller = new HealthController(); });

  it('returns process health without exposing configuration', () => {
    const response = controller.getHealth();
    expect(response.status).toBe('ok');
    expect(response.service).toBe('hatuendi-api');
    expect(Number.isNaN(Date.parse(response.timestamp))).toBe(false);
    expect(response.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(Object.keys(response).sort()).toEqual(['service','status','timestamp','uptimeSeconds']);
  });
});
