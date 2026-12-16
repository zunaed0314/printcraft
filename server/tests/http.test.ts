import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';

const xhr = { 'X-Requested-With': 'XMLHttpRequest' };

describe('HTTP surface (Express 5, no database needed)', () => {
  it('GET /api/health is public', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('GET /api/meta returns reference data including auth capabilities', async () => {
    const res = await request(app).get('/api/meta');
    expect(res.status).toBe(200);
    expect(res.body.data.pricing.perLayer).toBe(150);
    expect(res.body.data.areas).toContain('Dhaka');
    expect(res.body.data.auth).toEqual({ googleOAuthEnabled: false });
  });

  it('unknown routes use the standard error envelope', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: 'ROUTE_NOT_FOUND' } });
  });

  it('protected routes reject anonymous callers', async () => {
    const res = await request(app).get('/api/account/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    expect((await request(app).get('/api/cart')).status).toBe(401);
  });

  it('blocks state-changing Express API requests without the CSRF header', async () => {
    const res = await request(app).post('/api/orders/checkout').send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_BLOCKED');
  });

  it('rejects NoSQL operator keys in request body before reaching controllers', async () => {
    const res = await request(app)
      .post('/api/account/set-password')
      .set(xhr)
      .send({ newPassword: { $gt: '' } });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('rejects NoSQL operator keys in query params cleanly under Express 5', async () => {
    const res = await request(app).get('/api/products?search[$ne]=abc');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('rejects malformed ids before touching the database', async () => {
    const res = await request(app).get('/api/products/not-an-id');
    expect(res.status).toBe(422);
  });

  it('caps pagination limits cleanly without mutating Express 5 read-only req.query', async () => {
    const res = await request(app).get('/api/products?limit=5000');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed JSON cleanly', async () => {
    const res = await request(app)
      .post('/api/orders/checkout')
      .set(xhr)
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('MALFORMED_JSON');
  });

  it('refuses disallowed CORS origins', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
  });
});
