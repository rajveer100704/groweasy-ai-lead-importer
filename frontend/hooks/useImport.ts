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
      let errorMessage = 'An error occurred during import';
      if (axios.isAxiosError(error)) {
        if (error.response) {
          const status = error.response.status;
          const apiMessage = error.response.data?.error?.message;
          if (status === 429) {
            errorMessage = 'Gemini AI API quota exceeded. Please try again later.';
          } else if (status === 413) {
            errorMessage = 'The CSV file exceeds the maximum size limit of 10MB.';
          } else if (status === 400) {
            errorMessage = apiMessage || 'Invalid CSV format or validation failed.';
          } else {
            errorMessage = apiMessage || `Server returned error (${status}).`;
          }
        } else if (error.request) {
          errorMessage = 'Network error: No response received from server. Please verify your connection.';
        } else {
          errorMessage = error.message;
        }
      } else {
        errorMessage = error.message || errorMessage;
      }
      onError(errorMessage);
    },
  });
}
