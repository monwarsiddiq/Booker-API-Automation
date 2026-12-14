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
          `firstname=${createdBooking.payload.lastname}`,
          '--env-var',
          `firstname=${createdBooking.payload.totalprice}`,
          '--reporters',
          'cli',
        ],
        { stdio: 'inherit' }
      );
    });

    test('PUT replaces the booking and is idempotent', async ({ api, token, createdBooking }) => {
      const updated = newBooking({ firstname: 'Grace', totalprice: 777 });
      const headers = { Cookie: `token=${token}` };

      const first = await api.put(`/booking/${createdBooking.id}`, { data: updated, headers });
      expect(first.status()).toBe(200);

      const second = await api.put(`/booking/${createdBooking.id}`, { data: updated, headers });
      expect(second.status()).toBe(200);                       // idempotent
      expect(await second.json()).toEqual(await first.json()); // same result twice
    });

    test('Delete the booking, and a second delete does not 500', async ({ api, token, createdBooking }) => {
      const headers = { Cookie: `token=${token}` };
      expect((await api.delete(`/booking/${createdBooking.id}`, { headers })).status()).toBe(201);
      expect((await api.get(`/booking/${createdBooking.id}`)).status()).toBe(404);
      expect([404, 405, 201]).toContain(
        (await api.delete(`/booking/${createdBooking.id}`, { headers })).status()
      ); // document the real behaviour; a 500 here is a defect
  });
});