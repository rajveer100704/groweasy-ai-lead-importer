import Papa from 'papaparse';
import { ParsedRow } from '../../types';
import { AppError } from '../../types/errors';

/**
 * Parses a CSV buffer into row objects.
 */
export async function parseCSV(buffer: Buffer): Promise<ParsedRow[]> {
  const csvString = buffer.toString('utf8');
  
  return new Promise((resolve, reject) => {
    Papa.parse<ParsedRow>(csvString, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          return reject(new AppError('Failed to parse CSV file', 400, 'INVALID_FILE_FORMAT'));
        }
        
        // Remove rows where all values are empty
        const cleanData = results.data.filter((row) => {
          return Object.values(row).some((val) => val && val.trim() !== '');
        });
        
        if (cleanData.length === 0) {
          return reject(new AppError('The uploaded CSV file contains no records.', 400, 'EMPTY_CSV'));
        }
        
        resolve(cleanData);
      },
      error: (error: any) => {
        reject(new AppError(error.message, 400, 'INVALID_FILE_FORMAT'));
      }
    });
  });
}
