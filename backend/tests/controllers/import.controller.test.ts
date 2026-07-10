import { Request, Response, NextFunction } from 'express';
import { handleImport } from '../../src/controllers/import.controller';
import { importLeads } from '../../src/services/lead-import.service';
import { AppError } from '../../src/types/errors';

// Mock the lead import service
jest.mock('../../src/services/lead-import.service');
const mockedImportLeads = jest.mocked(importLeads);

describe('Import Controller Tests', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    mockRes = {
      status: statusMock,
    };
    mockNext = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should process the CSV import and return 200 on success', async () => {
    mockReq = {
      file: {
        fieldname: 'file',
        originalname: 'facebook-leads.csv',
        encoding: '7bit',
        mimetype: 'text/csv',
        buffer: Buffer.from('full_name,email_address\nRajveer Singh,rajveer@gmail.com'),
        size: 50,
        stream: null as any,
        destination: '',
        filename: '',
        path: '',
      },
    };

    const mockImportResponse = {
      success: true,
      summary: { total: 1, imported: 1, skipped: 0 },
      records: [
        {
          created_at: '',
          name: 'Rajveer Singh',
          email: 'rajveer@gmail.com',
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
      ],
      skipped: [],
    };

    mockedImportLeads.mockResolvedValue(mockImportResponse as any);

    await handleImport(mockReq as Request, mockRes as Response, mockNext);

    expect(mockedImportLeads).toHaveBeenCalledWith(mockReq.file?.buffer, undefined);
    expect(statusMock).toHaveBeenCalledWith(200);
    expect(jsonMock).toHaveBeenCalledWith(mockImportResponse);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should throw 400 AppError if no file is uploaded', async () => {
    mockReq = {
      file: undefined,
    };

    await handleImport(mockReq as Request, mockRes as Response, mockNext);

    expect(mockedImportLeads).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    const errorArg = (mockNext as jest.Mock).mock.calls[0][0];
    expect(errorArg.statusCode).toBe(400);
    expect(errorArg.errorCode).toBe('NO_FILE');
    expect(errorArg.message).toContain('No file uploaded');
  });

  it('should pass downstream errors to the next middleware', async () => {
    mockReq = {
      file: {
        fieldname: 'file',
        originalname: 'invalid.csv',
        encoding: '7bit',
        mimetype: 'text/csv',
        buffer: Buffer.from(''),
        size: 0,
        stream: null as any,
        destination: '',
        filename: '',
        path: '',
      },
    };

    const serviceError = new Error('Parsing failed');
    mockedImportLeads.mockRejectedValue(serviceError);

    await handleImport(mockReq as Request, mockRes as Response, mockNext);

    expect(mockedImportLeads).toHaveBeenCalledWith(mockReq.file?.buffer, undefined);
    expect(mockNext).toHaveBeenCalledWith(serviceError);
    expect(statusMock).not.toHaveBeenCalled();
  });
});
