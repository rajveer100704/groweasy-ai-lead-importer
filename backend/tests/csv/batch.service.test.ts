import { buildBatches } from '../../src/services/csv/batch.service';
import { LLMInputRecord } from '../../src/types';

describe('buildBatches', () => {
  it('splits 60 rows into 3 batches of 20', () => {
    const rows = Array(60).fill({ name: 'Test' }) as LLMInputRecord[];
    const batches = buildBatches(rows, 20);
    expect(batches).toHaveLength(3);
    expect(batches[0]).toHaveLength(20);
    expect(batches[2]).toHaveLength(20);
  });

  it('handles last batch smaller than batch size', () => {
    const rows = Array(45).fill({ name: 'Test' }) as LLMInputRecord[];
    const batches = buildBatches(rows, 20);
    expect(batches).toHaveLength(3);
    expect(batches[2]).toHaveLength(5);
  });

  it('handles exactly 1 row', () => {
    const rows = [{ name: 'Test' }] as LLMInputRecord[];
    const batches = buildBatches(rows, 20);
    expect(batches).toHaveLength(1);
    expect(batches[0]).toHaveLength(1);
  });

  it('does not mutate input array', () => {
    const rows = Array(5).fill({ name: 'Test' }) as LLMInputRecord[];
    const original = [...rows];
    buildBatches(rows, 2);
    expect(rows).toEqual(original);
  });
});
