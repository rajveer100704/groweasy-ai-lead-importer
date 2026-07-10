import { validateAIResponse } from '../../src/validators/crm.validator';

describe('validateAIResponse', () => {
  const validRecord = {
    created_at: '2026-05-13T14:20:48',
    name: 'John Doe',
    email: 'john@example.com',
    country_code: '+91',
    mobile_without_country_code: '9876543210',
    company: 'GrowEasy',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'GOOD_LEAD_FOLLOW_UP',
    crm_note: 'Test note',
    data_source: '',
    possession_time: '',
    description: '',
  };

  it('accepts a valid record', () => {
    const result = validateAIResponse({ records: [validRecord] });
    expect(result).toHaveLength(1);
  });

  it('rejects invalid crm_status', () => {
    const invalid = { ...validRecord, crm_status: 'INVALID_STATUS' };
    expect(() => validateAIResponse({ records: [invalid] })).toThrow();
  });

  it('accepts empty string for crm_status', () => {
    const empty = { ...validRecord, crm_status: '' };
    const result = validateAIResponse({ records: [empty] });
    expect(result[0]?.crm_status).toBe('');
  });

  it('rejects invalid data_source', () => {
    const invalid = { ...validRecord, data_source: 'facebook_ads' };
    expect(() => validateAIResponse({ records: [invalid] })).toThrow();
  });

  it('accepts all 4 valid crm_status values', () => {
    const statuses = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'] as const;
    for (const status of statuses) {
      const record = { ...validRecord, crm_status: status };
      expect(() => validateAIResponse({ records: [record] })).not.toThrow();
    }
  });
});
