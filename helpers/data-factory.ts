import { faker } from '@faker-js/faker';

export const newBooking = (overrides: Record<string, unknown> = {}) => ({
    firstname: faker.person.firstName(),
    lastname: faker.person.lastName(),
    totalprice: faker.number.int({ min: 1, max: 9999 }),
    depositpaid: true,
    bookingdates: { checkin: '2026-12-25', checkout: '2026-12-31' },
    additionalneeds: 'Breakfast',
    ...overrides            // one knob per test: newBooking({ totalprice: -1 })
});