// import Ajv from 'ajv';
import Ajv2020Module from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';
import bookingSchema from '../data/booking.schema.json' with { type: "json" };

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const addFormats = addFormatsModule.default ?? addFormatsModule;

const ajv = addFormats(new Ajv2020({ allErrors: true, strict: false }));
const validateBooking = ajv.compile(bookingSchema);

export function expectValidBooking(payload: unknown) {
  if (!validateBooking(payload)) {
    throw new Error('Schema mismatch → ' + ajv.errorsText(validateBooking.errors));
  }
}