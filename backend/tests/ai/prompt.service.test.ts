import { buildExtractionPrompt } from '../../src/services/ai/prompt.service';
import { LLMInputRecord } from '../../src/types';

describe('buildExtractionPrompt', () => {
  it('includes data source values in prompt', () => {
    const prompt = buildExtractionPrompt([{ name: 'Test' }]);
    expect(prompt).toContain('leads_on_demand');
    expect(prompt).toContain('meridian_tower');
    expect(prompt).toContain('eden_park');
    expect(prompt).toContain('varah_swamy');
    expect(prompt).toContain('sarjapur_plots');
  });

  it('includes crm_status values in prompt', () => {
    const prompt = buildExtractionPrompt([{ name: 'Test' }]);
    expect(prompt).toContain('GOOD_LEAD_FOLLOW_UP');
    expect(prompt).toContain('DID_NOT_CONNECT');
    expect(prompt).toContain('BAD_LEAD');
    expect(prompt).toContain('SALE_DONE');
  });

  it('includes record count in prompt', () => {
    const rows = [{ name: 'A' }, { name: 'B' }] as LLMInputRecord[];
    const prompt = buildExtractionPrompt(rows);
    expect(prompt).toContain('2');
  });

  it('includes serialized records', () => {
    const rows = [{ lead_name: 'Rajveer', phone: '9876543210' }] as LLMInputRecord[];
    const prompt = buildExtractionPrompt(rows);
    expect(prompt).toContain('Rajveer');
    expect(prompt).toContain('9876543210');
  });
});
