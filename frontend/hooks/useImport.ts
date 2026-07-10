import { useMutation } from '@tanstack/react-query';
import { importCSV } from '../services/import.service';
import { ImportResponse } from '../types';
import axios from 'axios';

interface UseImportParams {
  onSuccess: (data: ImportResponse) => void;
  onError: (error: string) => void;
}

export function useImport({ onSuccess, onError }: UseImportParams) {
  return useMutation<ImportResponse, Error, File>({
    mutationFn: importCSV,
    onSuccess: (data) => {
      if (data.success) {
        onSuccess(data);
      } else {
        onError(data.error?.message || 'Failed to import records');
      }
    },
    onError: (error: any) => {
      const apiMessage = error.response?.data?.error?.message;
      onError(apiMessage || error.message || 'An error occurred during import');
    },
  });
}
