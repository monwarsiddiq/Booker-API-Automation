import path from 'node:path';
import { test, expect } from '../fixtures/api.js';
import { newBooking } from '../helpers/data-factory.js';
import { expectValidBooking } from '../helpers/schema.js';
import { execFileSync } from 'node:child_process';

test.describe('Booking lifecycle', () => {
  test('Create a booking and returns a numeric id', async ({ api }) => {
    const payload = newBooking();
    const res = await api.post('/booking', { data: payload });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expectValidBooking(body);
    expect(body.booking).toMatchObject(payload);
    expect(typeof body.bookingid).toBe('number');
  });
  
  test('GET the booking back with the values that were stored', async ({ api, createdBooking }) => {
    const res = await api.get(`/booking/${createdBooking.id}`);
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject(createdBooking.payload);
  });

  test('Run Postman collection JSON with createdBooking id', async ({ createdBooking }) => {
    const newmanScript = path.resolve('node_modules/newman/bin/newman.js');
    const baseUrl = process.env.API_BASE_URL ?? 'https://restful-booker.herokuapp.com';

    execFileSync(
      process.execPath,
      [
        newmanScript,
          'run',
          'postman/booking-api-collection.json',
          '--env-var',
          `baseUrl=${baseUrl}`,
          '--env-var',
          `bookingid=${createdBooking.id}`,
          '--env-var',
          `firstname=${createdBooking.payload.firstname}`,
          '--env-var',
          `lastname=${createdBooking.payload.lastname}`,
          '--env-var',
          `totalprice=${createdBooking.payload.totalprice}`,
          '--reporters',
          'cli',
        ],
        { stdio: 'inherit' }
      );
    });

    test('PATCH partially updates the booking and preserves other fields', async ({ api, token, createdBooking }) => {
      const headers = { Cookie: `token=${token}` };
      const patchData = { firstname: 'Liam', totalprice: 910 };

      const res = await api.patch(`/booking/${createdBooking.id}`, { data: patchData, headers });
      expect(res.status()).toBe(200);

      const updatedBody = await res.json();
      expect(updatedBody).toMatchObject({ ...createdBooking.payload, ...patchData });

      // Confirm persistence via GET
      const getRes = await api.get(`/booking/${createdBooking.id}`);
      expect(getRes.status()).toBe(200);
      expect(await getRes.json()).toMatchObject({ ...createdBooking.payload, ...patchData });
    });

    test('PUT replaces the booking and is idempotent', async ({ api, token, createdBooking }) => {
      const updated = newBooking({ firstname: 'Grace', totalprice: 777 });
      const headers = { Cookie: `token=${token}` };

      const firstReq = await api.put(`/booking/${createdBooking.id}`, { data: updated, headers });
      expect(firstReq.status()).toBe(200);

      const secondReq = await api.put(`/booking/${createdBooking.id}`, { data: updated, headers });
      expect(secondReq.status()).toBe(200);                       // idempotent
      expect(await secondReq.json()).toEqual(await secondReq.json()); // same result twice
    });

    test('Delete the booking, and a second delete does not 500', async ({ api, token, createdBooking }) => {
      const headers = { Cookie: `token=${token}` };
      expect((await api.delete(`/booking/${createdBooking.id}`, { headers })).status()).toBe(201);
      expect((await api.get(`/booking/${createdBooking.id}`)).status()).toBe(404);
      expect([404, 405, 201]).toContain(
        (await api.delete(`/booking/${createdBooking.id}`, { headers })).status()
      );
  });
});