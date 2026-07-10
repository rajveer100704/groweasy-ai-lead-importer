import { importLeads } from '../../src/services/lead-import.service';
import { extractBatch } from '../../src/services/ai/extraction.service';
import { parseCSV } from '../../src/services/csv/parser.service';
import { mapToCRMRecord } from '../../src/mappers/crm.mapper';

// Mock dependecies
jest.mock('../../src/services/csv/parser.service');
jest.mock('../../src/services/ai/extraction.service');
jest.mock('../../src/mappers/crm.mapper');

const mockParseCSV = jest.mocked(parseCSV);
const mockExtractBatch = jest.mocked(extractBatch);
const mockMapToCRMRecord = jest.mocked(mapToCRMRecord);

describe('Lead Import Service Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should process import, return processingTimeMs, and attach requestId', async () => {
    const mockRows = [{ name: 'Test Lead', email: 'test@example.com' }];
    mockParseCSV.mockResolvedValue(mockRows);

    mockExtractBatch.mockResolvedValue([
      {
        created_at: '',
        name: 'Test Lead',
        email: 'test@example.com',
        country_code: '',
        mobile_without_country_code: '',
        company: '',
        city: '',
        state: '',
        country: '',
        lead_owner: '',
        crm_status: '',
        crm_note: '',
        data_source: '',
        possession_time: '',
        description: '',
      },
    ]);

    mockMapToCRMRecord.mockReturnValue({
      record: {
        created_at: '',
        name: 'Test Lead',
        email: 'test@example.com',
        country_code: '',
        mobile_without_country_code: '',
        company: '',
        city: '',
        state: '',
        country: '',
        lead_owner: '',
        crm_status: '',
        crm_note: '',
        data_source: '',
        possession_time: '',
        description: '',
      },
      skipped: null,
    });

    const buffer = Buffer.from('test');
    const response = await importLeads(buffer, 'test-request-id');

    expect(response.success).toBe(true);
    expect(response.requestId).toBe('test-request-id');
    expect(response.processingTimeMs).toBeGreaterThanOrEqual(0);
    expect(response.summary.total).toBe(1);
    expect(response.summary.imported).toBe(1);
    expect(response.summary.skipped).toBe(0);
    expect(response.summary.failed).toBe(0);
    expect(response.records).toHaveLength(1);
    expect(response.skippedPreview).toHaveLength(0);
    expect(response.skippedCount).toBe(0);
  });

  it('should handle partial batch failure and record warnings and failed counts', async () => {
    // 2 rows to force 2 batches if batchSize is 1
    const mockRows = [
      { name: 'Lead 1', email: 'lead1@example.com' },
      { name: 'Lead 2', email: 'lead2@example.com' },
    ];
    mockParseCSV.mockResolvedValue(mockRows);

    // Mock config batch size to 1 to create 2 batches
    const { config } = require('../../src/config');
    const originalBatchSize = config.batchSize;
    config.batchSize = 1;

    // Batch 1 succeeds, Batch 2 throws an error
    mockExtractBatch.mockImplementation(async (batch, index) => {
      if (index === 1) {
        return [
          {
            created_at: '',
            name: 'Lead 1',
            email: 'lead1@example.com',
            country_code: '',
            mobile_without_country_code: '',
            company: '',
            city: '',
            state: '',
            country: '',
            lead_owner: '',
            crm_status: '',
            crm_note: '',
            data_source: '',
            possession_time: '',
            description: '',
          },
        ];
      }
      throw new Error('Gemini API Error');
    });

    mockMapToCRMRecord.mockReturnValue({
      record: {
        created_at: '',
        name: 'Lead 1',
        email: 'lead1@example.com',
        country_code: '',
        mobile_without_country_code: '',
        company: '',
        city: '',
        state: '',
        country: '',
        lead_owner: '',
        crm_status: '',
        crm_note: '',
        data_source: '',
        possession_time: '',
        description: '',
      },
      skipped: null,
    });

    const buffer = Buffer.from('test');
    const response = await importLeads(buffer, 'test-request-id');

    expect(response.success).toBe(true);
    expect(response.summary.total).toBe(2);
    expect(response.summary.imported).toBe(1);
    expect(response.summary.skipped).toBe(0);
    expect(response.summary.failed).toBe(1);
    expect(response.records).toHaveLength(1);
    expect(response.warnings).toContain('Batch 2 failed: Gemini API Error');

    // Restore config
    config.batchSize = originalBatchSize;
  });

  it('should limit skippedPreview to 50 records but report full skippedCount', async () => {
    // Create 60 mock rows
    const mockRows = Array.from({ length: 60 }, (_, i) => ({
      name: `Lead ${i}`,
      email: `lead${i}@example.com`,
    }));
    mockParseCSV.mockResolvedValue(mockRows);

    // Mock extraction to return valid AI records
    mockExtractBatch.mockResolvedValue(
      Array.from({ length: 60 }, (_, i) => ({
        created_at: '',
        name: `Lead ${i}`,
        email: `lead${i}@example.com`,
        country_code: '',
        mobile_without_country_code: '',
        company: '',
        city: '',
        state: '',
        country: '',
        lead_owner: '',
        crm_status: '',
        crm_note: '',
        data_source: '',
        possession_time: '',
        description: '',
      }))
    );

    // Mock CRM mapper to skip all of them
    mockMapToCRMRecord.mockImplementation((aiRecord, originalRow) => {
      return {
        record: null,
        skipped: {
          reason: 'Record has no valid email and no valid mobile number',
          raw: originalRow,
        },
      };
    });

    // Mock config batch size to 60 to fit in 1 batch
    const { config } = require('../../src/config');
    const originalBatchSize = config.batchSize;
    config.batchSize = 100;

    const buffer = Buffer.from('test');
    const response = await importLeads(buffer, 'test-request-id');

    expect(response.success).toBe(true);
    expect(response.summary.total).toBe(60);
    expect(response.summary.imported).toBe(0);
    expect(response.summary.skipped).toBe(60);
    expect(response.skippedCount).toBe(60);
    expect(response.skippedPreview).toHaveLength(50);
    expect(response.skipped).toHaveLength(50); // compatibility alias

    config.batchSize = originalBatchSize;
  });
});
