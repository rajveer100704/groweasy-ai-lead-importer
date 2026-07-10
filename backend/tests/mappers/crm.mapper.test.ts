import { mapToCRMRecord } from '../../src/mappers/crm.mapper';
import { AIRecord } from '../../src/types';

describe('mapToCRMRecord', () => {
  const baseRecord: AIRecord = {
    created_at: '2026-07-08T12:00:00Z',
    name: 'Rajveer',
    email: 'raj@gmail.com',
    country_code: '+91',
    mobile_without_country_code: '9876543210',
    company: 'GrowEasy',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'GOOD_LEAD_FOLLOW_UP',
    crm_note: '',
    data_source: 'leads_on_demand',
    possession_time: '',
    description: '',
  };

  it('skips records with no email and no mobile', () => {
    const raw = { ...baseRecord, email: '', mobile_without_country_code: '' };
    const { record, skipped } = mapToCRMRecord(raw, {});
    expect(record).toBeNull();
    expect(skipped).not.toBeNull();
    expect(skipped?.reason).toContain('no valid email and no valid mobile');
  });

  it('does not skip records with only email', () => {
    const raw = { ...baseRecord, email: 'raj@gmail.com', mobile_without_country_code: '' };
    const { record, skipped } = mapToCRMRecord(raw, {});
    expect(record).not.toBeNull();
    expect(skipped).toBeNull();
  });

  it('does not skip records with only mobile', () => {
    const raw = { ...baseRecord, email: '', mobile_without_country_code: '9876543210' };
    const { record, skipped } = mapToCRMRecord(raw, {});
    expect(record).not.toBeNull();
    expect(skipped).toBeNull();
  });
});
