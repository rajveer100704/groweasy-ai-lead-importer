import React, { useState } from 'react';
import { DropZone } from './DropZone';

interface UploadCardProps {
  onFileSelected: (file: File) => void;
}

export function UploadCard({ onFileSelected }: UploadCardProps) {
  const [error, setError] = useState<string | null>(null);

  const handleFileDrop = (file: File) => {
    setError(null);

    // Frontend validation
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file (.csv)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large. Maximum size is 10MB.');
      return;
    }

    onFileSelected(file);
  };

  const loadDemoFile = async () => {
    try {
      setError(null);
      const response = await fetch('/facebook-leads.csv');
      if (!response.ok) throw new Error('Network response was not ok');
      const blob = await response.blob();
      const file = new File([blob], 'facebook-leads.csv', { type: 'text/csv' });
      onFileSelected(file);
    } catch (err: any) {
      setError('Failed to load demo CSV: ' + err.message);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6 max-w-xl mx-auto">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-gray-900">Import External Leads</h2>
        <p className="text-sm text-gray-500 mt-1">
          Upload a CSV file containing campaign, agency, or export leads to parse into CRM records.
        </p>
      </div>

      <DropZone onFileDrop={handleFileDrop} error={error} />

      <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
        <button
          onClick={loadDemoFile}
          className="text-[#3eb489] hover:underline font-medium cursor-pointer"
        >
          ⚡ Load Demo CSV (Instant preview)
        </button>
        <a
          href="/sample-leads.csv"
          download
          className="text-gray-400 hover:underline font-medium"
        >
          Download Template
        </a>
      </div>
    </div>
  );
}
