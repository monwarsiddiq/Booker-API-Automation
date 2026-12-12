import http, { type Response } from 'k6/http';
import { check, sleep } from 'k6';
import type { Options } from 'k6/options';

if (!__ENV.BASE_URL) {
  throw new Error('BASE_URL is required. Run with: k6 run -e BASE_URL=https://restful-booker.herokuapp.com perf/booking-load.ts');
}

const baseUrl: string = __ENV.BASE_URL.replace(/\/+$/, '');

export const options: Options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 20 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
  },
};

export default function (): void {
  const res: Response = http.get(`${baseUrl}/booking`);
  check(res, { '200 OK': (r) => r.status === 200 });
  sleep(1);
}