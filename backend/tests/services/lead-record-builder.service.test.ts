import { buildLLMInputRecord, buildLLMInputRecords } from '../../src/services/lead-record-builder.service';
import { NormalizedRow } from '../../src/types';

describe('lead-record-builder.service', () => {
  it('buildLLMInputRecord strips keys starting with underscore and returns correct types', () => {
    const raw: NormalizedRow = {
      name: 'Rajveer',
      email: 'raj@gmail.com',
      _internal_id: '12345',
    };
    const output = buildLLMInputRecord(raw);
    expect(output['name']).toBe('Rajveer');
    expect(output['email']).toBe('raj@gmail.com');
    expect(output['_internal_id']).toBeUndefined();
  });

  it('buildLLMInputRecords processes array of rows', () => {
    const raw: NormalizedRow[] = [
      { name: 'A', _meta: '1' },
      { name: 'B', _meta: '2' },
    ];
    const output = buildLLMInputRecords(raw);
    expect(output).toHaveLength(2);
    expect(output[0]?.['name']).toBe('A');
    expect(output[0]?.['_meta']).toBeUndefined();
    expect(output[1]?.['name']).toBe('B');
    expect(output[1]?.['_meta']).toBeUndefined();
  });
});
