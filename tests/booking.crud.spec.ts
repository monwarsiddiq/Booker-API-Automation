import path from 'node:path';
import { test, expect } from '../fixtures/api.js';
import { newBooking } from '../helpers/data-factory.js';
import { expectValidBooking } from '../helpers/schema.js';
import { execFileSync } from 'node:child_process';

test.describe('Booking lifecycle', () => {
  test('API-POS-01 - Create a booking and returns a numeric id', async ({ api }) => {
    const payload = newBooking();
    const res = await api.post('/booking', { data: payload });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expectValidBooking(body);
    expect(body.booking).toMatchObject(payload);
    expect(typeof body.bookingid).toBe('number');
  });
  
  test('API-POS-02 - GET the booking back with the values that were stored', async ({ api, createdBooking }) => {
    const res = await api.get(`/booking/${createdBooking.id}`);
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject(createdBooking.payload);
  });

  test('API-POS-03 - Run Postman collection to verify negative scenarios', async ({ createdBooking }) => {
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
        '--reporters',
        'cli',
      ],
      { stdio: 'inherit' }
    );
  });

  test('API-POS-04 - PATCH partially updates the booking and preserves other fields', async ({ api, token, createdBooking }) => {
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

  test('API-POS-05 - PUT replaces the booking and is idempotent', async ({ api, token, createdBooking }) => {
    const updated = newBooking({ firstname: 'Grace', totalprice: 777 });
    const headers = { Cookie: `token=${token}` };

    const firstReq = await api.put(`/booking/${createdBooking.id}`, { data: updated, headers });
    expect(firstReq.status()).toBe(200);
    const firstBody = await firstReq.json();

    const secondReq = await api.put(`/booking/${createdBooking.id}`, { data: updated, headers });
    expect(secondReq.status()).toBe(200);

    const secondBody = await secondReq.json();
    expect(secondBody).toEqual(firstBody);
  });

  test('API-POS-06 - GET booking returns IDs including createdBooking', async ({ api, createdBooking }) => {
    const res = await api.get('/booking');
    expect(res.status()).toBe(200);

    const ids = (await res.json()) as Array<{ bookingid: number }>;
    expect(Array.isArray(ids)).toBe(true);
    expect(ids.some((item) => item.bookingid === createdBooking.id)).toBe(true);
  });

  test('API-POS-07 - Filter bookings by firstname and lastname', async ({ api, createdBooking }) => {
    const { firstname, lastname } = createdBooking.payload;
    const res = await api.get('/booking', { params: { firstname, lastname } });
    expect(res.status()).toBe(200);

    const matches = (await res.json()) as Array<{ bookingid: number }>;
    expect(matches.some((item) => item.bookingid === createdBooking.id)).toBe(true);
  });

  test('API-POS-08 - DELETE the booking, and a second delete does not gives 500', async ({ api, token, createdBooking }) => {
    const headers = { Cookie: `token=${token}` };
    expect((await api.delete(`/booking/${createdBooking.id}`, { headers })).status()).toBe(201);
    expect((await api.get(`/booking/${createdBooking.id}`)).status()).toBe(404);
    expect([404, 405, 201]).toContain((await api.delete(`/booking/${createdBooking.id}`, { headers })).status()
    );
  });
});