const request  = require('supertest');
const { createServer } = require('./server');

// Set a known secret for tests
process.env.INTERNAL_SECRET = 'test-secret';

describe('Health endpoint', () => {
  let app, httpServer;

  beforeAll(() => {
    ({ app, httpServer } = createServer());
  });

  afterAll(() => httpServer.close());

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Internal notify endpoint', () => {
  let app, httpServer;

  beforeAll(() => {
    ({ app, httpServer } = createServer());
  });

  afterAll(() => httpServer.close());

  it('rejects request with wrong secret', async () => {
    const res = await request(app)
      .post('/internal/notify')
      .set('x-internal-secret', 'wrong')
      .send({ userId: '1', title: 'Test', message: 'msg', type: 'DESIGN_UPLOADED' });

    expect(res.status).toBe(401);
  });

  it('rejects request with missing userId', async () => {
    const res = await request(app)
      .post('/internal/notify')
      .set('x-internal-secret', 'test-secret')
      .send({ title: 'Test', message: 'msg', type: 'DESIGN_UPLOADED' });

    expect(res.status).toBe(400);
  });

  it('accepts valid internal request', async () => {
    const res = await request(app)
      .post('/internal/notify')
      .set('x-internal-secret', 'test-secret')
      .send({ userId: '42', title: 'New Design', message: 'uploaded', type: 'DESIGN_UPLOADED', link: '/designs/1' });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
