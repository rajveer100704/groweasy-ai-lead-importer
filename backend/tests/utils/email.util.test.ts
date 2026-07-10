import { isValidEmail } from '../../src/utils/email.util';

describe('isValidEmail', () => {
  it.each([
    ['john@example.com', true],
    ['j+tag@domain.co.in', true],
    ['', false],
    ['not-an-email', false],
    ['missing@', false],
    ['@domain.com', false],
  ])('validates "%s" → %s', (email, expected) => {
    expect(isValidEmail(email)).toBe(expected);
  });
});
