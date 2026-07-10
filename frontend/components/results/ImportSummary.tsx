import React from 'react';
import { ImportSummary as SummaryType } from '../../types';

interface ImportSummaryProps {
  summary: SummaryType;
}

export function ImportSummary({ summary }: ImportSummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      <div className="bg-white rounded-lg border border-gray-100 p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Records</p>
        <p className="text-3xl font-bold text-gray-900 mt-2">{summary.total}</p>
      </div>

      <div className="bg-emerald-50/50 rounded-lg border border-emerald-100 p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Imported Successfully</p>
        <p className="text-3xl font-bold text-emerald-700 mt-2">{summary.imported}</p>
      </div>

      <div className="bg-amber-50/50 rounded-lg border border-amber-100 p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Skipped Records</p>
        <p className="text-3xl font-bold text-amber-700 mt-2">{summary.skipped}</p>
      </div>
    </div>
  );
}
