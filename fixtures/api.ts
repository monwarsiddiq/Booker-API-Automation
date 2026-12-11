import { test as base, type APIRequestContext } from '@playwright/test';

type Fixtures = { api: APIRequestContext; token: string };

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
  }
});
export { expect } from '@playwright/test';