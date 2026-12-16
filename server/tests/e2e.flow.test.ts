/**
 * End-to-end business flow against a REAL MongoDB. Skipped unless E2E_MONGODB_URI is set:
 *   E2E_MONGODB_URI=mongodb://127.0.0.1:27017/printcraft-e2e npm test
 * WARNING: the database named in the URI is dropped at the start of the run.
 */
import fs from 'node:fs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const E2E_URI = process.env.E2E_MONGODB_URI;
const xhr = { 'X-Requested-With': 'XMLHttpRequest', Origin: 'http://localhost:3000' };
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

describe.skipIf(!E2E_URI)('full marketplace flow with Better Auth (native MongoDB)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let app: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let admin: any, customer: any, seller: any, otherSeller: any;
  let productId = '';

  beforeAll(async () => {
    process.env.MONGODB_URI = E2E_URI!;
    app = (await import('../src/app.js')).default;
    const { connectDB, getDb } = await import('../src/db/connection.js');
    const { ensureIndexes } = await import('../src/db/indexes.js');
    const { toObjectId, usersCollection } = await import('../src/db/collections.js');
    const { getAuth, revokeUserSessions } = await import('../src/lib/auth.js');

    await connectDB();
    await getDb().dropDatabase();
    await ensureIndexes(getDb());

    // Seed an admin account through Better Auth
    const createdAdmin = await getAuth().api.signUpEmail({
      body: {
        name: 'Root Admin',
        username: 'root_admin',
        email: 'admin@test.dev',
        password: 'Admin12345',
      },
    });
    await revokeUserSessions(createdAdmin.user.id);
    await usersCollection().updateOne(
      { _id: toObjectId(createdAdmin.user.id) },
      { $set: { role: 'admin', isActive: true, emailVerified: true, updatedAt: new Date() } },
    );

    admin = request.agent(app);
    customer = request.agent(app);
    seller = request.agent(app);
    otherSeller = request.agent(app);
  });

  afterAll(async () => {
    const { disconnectDB, getDb } = await import('../src/db/connection.js');
    await getDb().dropDatabase();
    await disconnectDB();
    fs.rmSync('uploads', { recursive: true, force: true });
  });

  const loginWithUsername = (
    agent: { post: (url: string) => request.Test },
    username: string,
    password: string,
  ) => agent.post('/api/auth/sign-in/username').set(xhr).send({ username, password });

  const registerSeller = (agent: typeof seller, username: string, company: string) =>
    agent
      .post('/api/account/register-seller')
      .set(xhr)
      .field('username', username)
      .field('email', `${username}@shop.dev`)
      .field('password', 'Seller12345')
      .field('companyName', company)
      .field('phone', '01711111111')
      .field('address', '12 Market Road, Dhaka')
      .field('area', 'Dhaka')
      .attach('document', PNG, { filename: 'trade-license.png', contentType: 'image/png' });

  it('signs up, updates profile, changes password, and reads profile via Better Auth cookies', async () => {
    const signUp = await customer.post('/api/auth/sign-up/email').set(xhr).send({
      name: 'Rahim Uddin',
      username: 'Rahim',
      email: 'RAHIM@mail.com',
      password: 'Passw0rd99',
      phone: '01712345678',
      address: 'House 5, Road 3, Mirpur',
      area: 'Dhaka',
      // Attempt role tampering — Better Auth + our hook must ignore this!
      role: 'admin',
    });
    expect(signUp.status).toBe(200);
    expect(signUp.body.user.username).toBe('rahim');
    expect(signUp.body.user.role).toBe('customer');

    const cookies = (signUp.headers['set-cookie'] as unknown as string[]).join(';');
    expect(cookies).toMatch(/better-auth\.session_token=.*HttpOnly/i);

    const me = await customer.get('/api/account/me');
    expect(me.status).toBe(200);
    expect(me.body.data.role).toBe('customer');
    expect(me.body.data.hasPassword).toBe(true);

    // Profile update directly through Better Auth
    const updated = await customer.post('/api/auth/update-user').set(xhr).send({
      name: 'Rahim Ahmed',
      area: 'Sylhet',
    });
    expect(updated.status).toBe(200);

    const meAfterUpdate = await customer.get('/api/account/me');
    expect(meAfterUpdate.body.data.name).toBe('Rahim Ahmed');
    expect(meAfterUpdate.body.data.area).toBe('Sylhet');

    // Change password via Better Auth, then sign back in with username
    const changed = await customer.post('/api/auth/change-password').set(xhr).send({
      currentPassword: 'Passw0rd99',
      newPassword: 'NewPassw0rd99',
      revokeOtherSessions: true,
    });
    expect(changed.status).toBe(200);

    await customer.post('/api/auth/sign-out').set(xhr).send({});
    expect((await customer.get('/api/account/me')).status).toBe(401);

    expect((await loginWithUsername(customer, 'rahim', 'Passw0rd99')).status).toBe(401);
    expect((await loginWithUsername(customer, 'rahim', 'NewPassw0rd99')).status).toBe(200);
  });

  it('seller applications require admin approval before Better Auth allows login', async () => {
    expect((await registerSeller(seller, 'tshirt_hub', 'T-Shirt Hub')).status).toBe(201);
    expect((await registerSeller(otherSeller, 'rival_prints', 'Rival Prints')).status).toBe(201);

    const pending = await loginWithUsername(seller, 'tshirt_hub', 'Seller12345');
    expect(pending.status).toBe(403);

    expect((await loginWithUsername(admin, 'root_admin', 'Admin12345')).status).toBe(200);
    const list = await admin.get('/api/admin/seller-requests?status=pending');
    expect(list.status).toBe(200);
    expect(list.body.meta.total).toBe(2);

    for (const row of list.body.data) {
      const review = await admin
        .patch(`/api/admin/seller-requests/${row.id}`)
        .set(xhr)
        .send({ action: 'approve' });
      expect(review.status).toBe(200);
    }

    expect((await loginWithUsername(seller, 'tshirt_hub', 'Seller12345')).status).toBe(200);
    expect((await loginWithUsername(otherSeller, 'rival_prints', 'Seller12345')).status).toBe(200);

    // Customers cannot reach admin APIs
    expect((await customer.get('/api/admin/stats')).status).toBe(403);
  });

  it('sellers manage their catalogue; others cannot tamper with it', async () => {
    const created = await seller
      .post('/api/products')
      .set(xhr)
      .field('name', 'Classic Tee')
      .field('price', '450')
      .field('colors', 'white,Black')
      .field('sizes', 'M')
      .field('sizes', 'L')
      .attach('image', PNG, { filename: 'tee.png', contentType: 'image/png' });
    expect(created.status).toBe(201);
    productId = created.body.data.id;
    expect(created.body.data.colors).toEqual(['white', 'black']);

    for (let i = 1; i <= 13; i++) {
      await seller
        .post('/api/products')
        .set(xhr)
        .field('name', `Tee ${i}`)
        .field('price', String(100 + i))
        .field('colors', 'red')
        .field('sizes', 'XL')
        .attach('image', PNG, { filename: 't.png', contentType: 'image/png' });
    }

    const fake = await seller
      .post('/api/products')
      .set(xhr)
      .field('name', 'Evil')
      .field('price', '10')
      .field('colors', 'red')
      .field('sizes', 'M')
      .attach('image', Buffer.from('<?php system($_GET[0]); ?> this is not an image'), {
        filename: 'x.png',
        contentType: 'image/png',
      });
    expect(fake.status).toBe(422);
    expect(fake.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');

    expect((await otherSeller.delete(`/api/products/${productId}`).set(xhr)).status).toBe(404);
    expect((await otherSeller.patch(`/api/products/${productId}`).set(xhr).send({ price: 1 })).status).toBe(404);
    expect((await customer.delete(`/api/products/${productId}`).set(xhr)).status).toBe(403);
  });

  it('cart -> checkout -> seller fulfilment', async () => {
    const add = await customer
      .post('/api/cart/items')
      .set(xhr)
      .send({ productId, size: 'M', color: 'white', quantity: 2 });
    expect(add.status).toBe(201);

    await customer
      .post('/api/cart/items')
      .set(xhr)
      .send({ productId, size: 'M', color: 'white', quantity: 1 });

    const cart = await customer.get('/api/cart');
    expect(cart.body.data.items).toHaveLength(1);
    expect(cart.body.data.items[0].quantity).toBe(3);
    expect(cart.body.data.subtotal).toBe(1350);

    const co = await customer.post('/api/orders/checkout').set(xhr).send({});
    expect(co.status).toBe(201);
    const order = co.body.data[0];
    expect(order.totalPrice).toBe(1350);

    expect((await seller.patch(`/api/orders/${order.id}/status`).set(xhr).send({ status: 'confirmed' })).status).toBe(200);
    const done = await seller.patch(`/api/orders/${order.id}/status`).set(xhr).send({ status: 'delivered' });
    expect(done.body.data.status).toBe('delivered');
  });

  it('custom designs, custom orders, ratings, reports, and admin stats work end-to-end', async () => {
    const designRes = await customer
      .post('/api/designs')
      .set(xhr)
      .send({
        name: 'Dhaka Street Tee',
        color: '#000000',
        size: 'L',
        layers: [
          {
            kind: 'icon',
            src: '/designer/icons/1.png',
            x: 0.25,
            y: 0.2,
            width: 0.5,
            height: 0.4,
            rotation: 0,
          },
        ],
      });
    expect(designRes.status).toBe(201);
    expect(designRes.body.data.unitPrice).toBe(250);
    const designId = designRes.body.data.id;

    const customOrderRes = await customer
      .post('/api/orders/custom')
      .set(xhr)
      .send({ designId, quantity: 2 });
    expect(customOrderRes.status).toBe(201);
    expect(customOrderRes.body.data.totalPrice).toBe(500);

    const ratingRes = await customer
      .put('/api/ratings/me')
      .set(xhr)
      .send({ score: 5, comment: 'Great print quality' });
    expect(ratingRes.status).toBe(200);
    expect(ratingRes.body.data.score).toBe(5);

    const summaryRes = await request(app).get('/api/ratings/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.average).toBe(5);
    expect(summaryRes.body.data.count).toBe(1);

    const reportRes = await customer
      .post('/api/reports')
      .set(xhr)
      .send({ title: 'Delivery inquiry', description: 'Just testing report submission flow.' });
    expect(reportRes.status).toBe(201);

    const adminReports = await admin.get('/api/reports');
    expect(adminReports.status).toBe(200);
    expect(adminReports.body.data[0].author.username).toBe('rahim');

    const statsRes = await admin.get('/api/admin/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.pendingCustomOrders).toBe(1);
    expect(statsRes.body.data.openReports).toBe(1);
    expect(statsRes.body.data.revenue).toBe(1350);
  });

  it('disabling a seller revokes Better Auth sessions and hides their products', async () => {
    const users = await admin.get('/api/admin/users?role=seller&search=tshirt');
    const sellerId = users.body.data[0].id;

    expect((await admin.patch(`/api/admin/users/${sellerId}/status`).set(xhr).send({ isActive: false })).status).toBe(200);
    expect((await seller.get('/api/products/mine')).status).toBe(401);
    expect((await request(app).get('/api/products')).body.meta.total).toBe(0);
    expect((await loginWithUsername(seller, 'tshirt_hub', 'Seller12345')).status).toBe(403);
  });
});
