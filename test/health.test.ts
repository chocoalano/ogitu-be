import { describe, expect, it, beforeAll } from 'bun:test';
import app from '../src/index';

describe('Health Check Endpoints', () => {
  it('should return API status on root endpoint', async () => {
    const response = await app.handle(new Request('http://localhost:3001/'));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('success', true);
    expect(data).toHaveProperty('message');
    expect(data).toHaveProperty('version');
    expect(data).toHaveProperty('timestamp');
  });

  it('should return health status', async () => {
    const response = await app.handle(new Request('http://localhost:3001/health'));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('success');
    expect(data).toHaveProperty('message');
    expect(data).toHaveProperty('database');
    expect(data).toHaveProperty('timestamp');
  });
});
