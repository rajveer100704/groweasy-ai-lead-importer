import React, { useState } from 'react';
import { WorkflowState, ImportResponse } from '../types';
import { useCSVParser } from '../hooks/useCSVParser';
import { useImport } from '../hooks/useImport';
import { UploadCard } from './upload/UploadCard';
import { PreviewTable } from './preview/PreviewTable';
import { ImportProgress } from './processing/ImportProgress';
import { ImportSummary } from './results/ImportSummary';
import { ResultTable } from './results/ResultTable';
import { SkippedTable } from './results/SkippedTable';
import { ErrorBanner } from './common/ErrorBanner';

export function ImportWorkflow() {
  const [state, setState] = useState<WorkflowState>('IDLE');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  const { rows, headers, fileName, error: parseError, parseFile, reset: resetParser } = useCSVParser();

  // Fake step progression in processing phase
  const startProgressSimulation = () => {
    setCurrentStep(1);
    const intervals = [
      setTimeout(() => setCurrentStep(2), 1500),
      setTimeout(() => setCurrentStep(3), 3000),
      setTimeout(() => setCurrentStep(4), 7000),
    ];
    return () => intervals.forEach(clearTimeout);
  };

  const importMutation = useImport({
    onSuccess: (data) => {
      setImportResult(data);
      setState('RESULTS');
    },
    onError: (errMsg) => {
      setApiError(errMsg);
      setState('ERROR');
    },
  });

  const handleFileSelected = (file: File) => {
    setSelectedFile(file);
    parseFile(file);
    setState('PREVIEW');
  };

  const handleConfirmImport = () => {
    if (!selectedFile) return;
    setState('IMPORTING');
    startProgressSimulation();
    importMutation.mutate(selectedFile);
  };

  const handleCancel = () => {
    setSelectedFile(null);
    resetParser();
    setState('IDLE');
  };

  const handleImportAnother = () => {
    setSelectedFile(null);
    setImportResult(null);
    setApiError(null);
    resetParser();
    setState('IDLE');
  };

  return (
    <div className="w-full py-10 px-4">
      {state === 'IDLE' && (
        <UploadCard onFileSelected={handleFileSelected} />
      )}

      {state === 'PREVIEW' && (
        <>
          {parseError ? (
            <div className="max-w-xl mx-auto space-y-4">
              <ErrorBanner message={parseError} />
              <button
                onClick={handleCancel}
                className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-md transition font-medium"
              >
                Go Back
              </button>
            </div>
          ) : (
            <PreviewTable
              headers={headers}
              rows={rows}
              fileName={fileName}
              onCancel={handleCancel}
              onConfirm={handleConfirmImport}
            />
          )}
        </>
      )}

      {state === 'IMPORTING' && (
        <ImportProgress currentStep={currentStep} />
      )}

      {state === 'RESULTS' && importResult && (
        <div className="space-y-6 max-w-7xl mx-auto">
          <ImportSummary summary={importResult.summary} />
          
          <ResultTable records={importResult.records} />
          
          <SkippedTable skipped={importResult.skipped} skippedCount={importResult.skippedCount} />

          <div className="flex justify-start">
            <button
              onClick={handleImportAnother}
              className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700 transition"
            >
              Import Another File
            </button>
          </div>
        </div>
      )}

      {state === 'ERROR' && (
        <div className="max-w-xl mx-auto space-y-6">
          <ErrorBanner message={apiError || 'An unexpected error occurred.'} />
          <div className="flex justify-end gap-3">
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-gray-200 bg-white hover:bg-gray-50 rounded-md text-sm font-medium text-gray-700 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmImport}
              className="px-4 py-2 bg-[#3eb489] hover:bg-[#329873] rounded-md text-sm font-medium text-white shadow transition"
            >
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
