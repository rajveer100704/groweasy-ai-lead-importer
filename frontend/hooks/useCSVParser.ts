import { useState } from 'react';
import Papa from 'papaparse';

export interface CSVParserResult {
  rows: Record<string, string>[];
  headers: string[];
  fileName: string;
  error: string | null;
  parseFile: (file: File) => void;
  reset: () => void;
}

export function useCSVParser(): CSVParserResult {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const parseFile = (file: File) => {
    setFileName(file.name);
    setError(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        if (result.errors.length > 0) {
          setError(result.errors[0]?.message || 'Failed to parse CSV file');
          return;
        }

        const cleanData = result.data.filter((row) => {
          return Object.values(row).some((val) => val && val.trim() !== '');
        });

        if (cleanData.length === 0) {
          setError('CSV file contains no data rows');
          return;
        }

        setRows(cleanData);
        setHeaders(result.meta.fields || []);
      },
      error: (err) => {
        setError(err.message || 'Error occurred during parsing');
      },
    });
  };

  const reset = () => {
    setRows([]);
    setHeaders([]);
    setFileName('');
    setError(null);
  };

  return {
    rows,
    headers,
    fileName,
    error,
    parseFile,
    reset,
  };
}
