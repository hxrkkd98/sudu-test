import { expect } from 'chai';
import request from 'supertest';
import { app, resetDb } from './helpers.js';

const creds = { email: 'Floor.Manager@Test.local', password: 'password123', name: 'Floor Manager' };

const refreshCookie = (res) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('refresh_token='));

describe('Auth API', () => {
  beforeEach(resetDb);

  it('registers, returns an access token and sets an HttpOnly refresh cookie', async () => {
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).to.equal(201);
    expect(res.body.user).to.include({ email: 'floor.manager@test.local', name: 'Floor Manager' });
    expect(res.body.user).to.not.have.property('passwordHash');
    expect(res.body.accessToken).to.be.a('string');
    expect(refreshCookie(res)).to.match(/HttpOnly/i).and.match(/Path=\/api\/auth/);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(creds);
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).to.equal(409);
    expect(res.body.error.code).to.equal('CONFLICT');
  });

  it('logs in and reads the profile with the bearer token', async () => {
    await request(app).post('/api/auth/register').send(creds);
    const login = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    expect(login.status).to.equal(200);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.status).to.equal(200);
    expect(me.body.user.email).to.equal('floor.manager@test.local');
  });

  it('rejects a wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send(creds);
    const res = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'wrong-password' });
    expect(res.status).to.equal(401);
  });

  it('refreshes with the cookie, and logout-all revokes old refresh tokens', async () => {
    const reg = await request(app).post('/api/auth/register').send(creds);
    const cookie = refreshCookie(reg).split(';')[0];

    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(refreshed.status).to.equal(200);
    expect(refreshed.body.accessToken).to.be.a('string');

    await request(app).post('/api/auth/logout-all').set('Authorization', `Bearer ${refreshed.body.accessToken}`);

    const revoked = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(revoked.status).to.equal(401);
  });

  it('returns 401 from /refresh without a cookie', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).to.equal(401);
  });
});

describe('Health & routing', () => {
  it('GET /healthz reports the database as reachable', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).to.equal(200);
    expect(res.body).to.deep.equal({ status: 'ok', db: 'ok' });
  });

  it('unknown routes return a structured 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).to.equal(404);
    expect(res.body.error.code).to.equal('NOT_FOUND');
  });
});
