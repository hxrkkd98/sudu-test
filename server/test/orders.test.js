import { expect } from 'chai';
import request from 'supertest';
import { app, prisma, resetDb, authHeader } from './helpers.js';

const futureDate = (days) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

describe('Orders API', () => {
  let auth;

  beforeEach(async () => {
    await resetDb();
    auth = await authHeader();
  });

  describe('POST /api/orders', () => {
    it('creates a valid order, returns 201 and persists it', async () => {
      const payload = { productName: '  Gear   Housing GH-1 ', quantity: 250, dueDate: futureDate(7) };

      const res = await request(app).post('/api/orders').set('Authorization', auth).send(payload);

      expect(res.status).to.equal(201);
      expect(res.body).to.include({
        productName: 'Gear Housing GH-1', // sanitized: trimmed + whitespace collapsed
        quantity: 250,
        status: 'Pending',
        dueDate: payload.dueDate,
      });
      expect(res.body.id).to.be.a('number');
      expect(res.body.priorityScore).to.be.within(1, 100);
      expect(res.headers.location).to.equal(`/api/orders/${res.body.id}`);

      const row = await prisma.productionOrder.findUnique({ where: { id: res.body.id } });
      expect(row).to.not.equal(null);
      expect(row.productName).to.equal('Gear Housing GH-1');
      expect(row.status).to.equal('PENDING');
    });

    it('rejects a negative quantity with 400 and a structured error', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', auth)
        .send({ productName: 'Widget', quantity: -5, dueDate: futureDate(3) });

      expect(res.status).to.equal(400);
      expect(res.body.error.code).to.equal('VALIDATION_ERROR');
      expect(res.body.error.details.map((d) => d.field)).to.include('quantity');
      expect(await prisma.productionOrder.count()).to.equal(0);
    });

    it('rejects an invalid date with 400', async () => {
      for (const dueDate of ['2026-02-30', 'next tuesday', '31/12/2026']) {
        const res = await request(app)
          .post('/api/orders')
          .set('Authorization', auth)
          .send({ productName: 'Widget', quantity: 5, dueDate });
        expect(res.status, dueDate).to.equal(400);
        expect(res.body.error.details.map((d) => d.field)).to.include('dueDate');
      }
    });

    it('rejects missing fields, non-integer quantity and empty product name', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', auth)
        .send({ productName: '   ', quantity: 2.5 });
      expect(res.status).to.equal(400);
      const fields = res.body.error.details.map((d) => d.field);
      expect(fields).to.include.members(['productName', 'quantity', 'dueDate']);
    });

    it('rejects malformed JSON with 400', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', auth)
        .set('Content-Type', 'application/json')
        .send('{"productName": ');
      expect(res.status).to.equal(400);
      expect(res.body.error.code).to.equal('INVALID_JSON');
    });

    it('requires authentication', async () => {
      const res = await request(app).post('/api/orders').send({ productName: 'X', quantity: 1, dueDate: futureDate(1) });
      expect(res.status).to.equal(401);
      expect(res.body.error.code).to.equal('UNAUTHORIZED');
    });
  });

  describe('GET /api/orders', () => {
    beforeEach(async () => {
      for (const [productName, days] of [['Later', 20], ['Soonest', 1], ['Middle', 10]]) {
        await request(app).post('/api/orders').set('Authorization', auth).send({ productName, quantity: 10, dueDate: futureDate(days) });
      }
    });

    it('lists orders sorted by due date with a total count header', async () => {
      const res = await request(app).get('/api/orders').set('Authorization', auth);
      expect(res.status).to.equal(200);
      expect(res.body.map((o) => o.productName)).to.deep.equal(['Soonest', 'Middle', 'Later']);
      expect(res.headers['x-total-count']).to.equal('3');
    });

    it('filters by status and paginates', async () => {
      const first = (await request(app).get('/api/orders?limit=1').set('Authorization', auth)).body[0];
      await request(app).patch(`/api/orders/${first.id}`).set('Authorization', auth).send({ status: 'In Progress' });

      const filtered = await request(app).get('/api/orders?status=In%20Progress').set('Authorization', auth);
      expect(filtered.body).to.have.length(1);
      expect(filtered.body[0].id).to.equal(first.id);

      const page2 = await request(app).get('/api/orders?page=2&limit=2').set('Authorization', auth);
      expect(page2.body).to.have.length(1);
      expect(page2.headers['x-total-count']).to.equal('3');
    });

    it('rejects an unknown status filter with 400', async () => {
      const res = await request(app).get('/api/orders?status=Shipped').set('Authorization', auth);
      expect(res.status).to.equal(400);
    });

    it('returns counts per status from /summary', async () => {
      const res = await request(app).get('/api/orders/summary').set('Authorization', auth);
      expect(res.body).to.deep.equal({ total: 3, byStatus: { Pending: 3, 'In Progress': 0, Completed: 0 } });
    });
  });

  describe('PATCH /api/orders/:id', () => {
    let order;
    beforeEach(async () => {
      order = (
        await request(app).post('/api/orders').set('Authorization', auth).send({ productName: 'Valve', quantity: 40, dueDate: futureDate(2) })
      ).body;
    });

    it('advances the status and clears priority once completed', async () => {
      const inProgress = await request(app).patch(`/api/orders/${order.id}`).set('Authorization', auth).send({ status: 'In Progress' });
      expect(inProgress.status).to.equal(200);
      expect(inProgress.body.status).to.equal('In Progress');

      const done = await request(app).patch(`/api/orders/${order.id}`).set('Authorization', auth).send({ status: 'Completed' });
      expect(done.body.status).to.equal('Completed');
      expect(done.body.priorityScore).to.equal(null);
    });

    it('rejects an invalid status with 400', async () => {
      const res = await request(app).patch(`/api/orders/${order.id}`).set('Authorization', auth).send({ status: 'Done' });
      expect(res.status).to.equal(400);
      expect(res.body.error.details[0].field).to.equal('status');
    });

    it('returns 404 for an unknown order and 400 for a non-numeric id', async () => {
      const missing = await request(app).patch('/api/orders/999999').set('Authorization', auth).send({ status: 'Completed' });
      expect(missing.status).to.equal(404);
      expect(missing.body.error.code).to.equal('NOT_FOUND');

      const bad = await request(app).patch('/api/orders/abc').set('Authorization', auth).send({ status: 'Completed' });
      expect(bad.status).to.equal(400);
    });
  });
});
