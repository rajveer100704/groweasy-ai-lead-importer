import { normalizePhone } from '../../src/utils/phone.util';

describe('normalizePhone', () => {
  it.each([
    ['+919876543210', '9876543210'],
    ['+91 98765 43210', '9876543210'],
    ['919876543210', '9876543210'],
    ['9876543210', '9876543210'],
    ['+1 555-555-5555', '15555555555'],
    ['(555) 555-5555', '5555555555'],
    ['', ''],
  ])('normalizes "%s" → "%s"', (phone, expected) => {
    expect(normalizePhone(phone)).toBe(expected);
  });
});
