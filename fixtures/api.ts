import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { newBooking } from '../helpers/data-factory.js';

export type CreatedBooking = { id: number; payload: ReturnType<typeof newBooking>; };

type Fixtures = { api: APIRequestContext; token: string; createdBooking: CreatedBooking; };

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(request);
  },
  token: async ({ api }, use) => {
    const res = await api.post('/auth', {
      data: { username: process.env.API_USER, password: process.env.API_PASS }
    });
    // fail loudly here — a silent auth failure makes 40 tests lie
    if (!res.ok()) throw new Error(`Auth failed: ${res.status()} ${await res.text()}`);
    const { token } = await res.json();
    await use(token);
  },
  createdBooking: async ({ api, token }, use) => {
    const payload = newBooking();
    const res = await api.post('/booking', { data: payload });
    expect(res.status()).toBe(200);

    const body = await res.json();
    const id: number = body.bookingid;

    // Hand the created booking to the test
    await use({ id, payload });

    // Cleanup after the test finishes (requires auth token on restful-booker)
    const delRes = await api.delete(`/booking/${id}`, {
      headers: { Cookie: `token=${token}` },
    });
    expect([201, 404, 405]).toContain(delRes.status());
  }
});
export { expect } from '@playwright/test';