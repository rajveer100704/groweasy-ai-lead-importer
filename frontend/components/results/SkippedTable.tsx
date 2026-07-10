import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { SkippedRecord } from '../../types';

interface SkippedTableProps {
  skipped: SkippedRecord[];
  skippedCount?: number;
}

export function SkippedTable({ skipped, skippedCount }: SkippedTableProps) {
  const [isOpen, setIsOpen] = useState(false);

  const displayCount = skippedCount !== undefined ? skippedCount : skipped.length;
  const isTruncated = displayCount > skipped.length;

  if (displayCount === 0) return null;

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6 w-full max-w-7xl mx-auto mt-6">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left focus:outline-none"
      >
        <div>
          <h3 className="text-lg font-bold text-red-800">Skipped Records ({displayCount})</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {isTruncated 
              ? `Showing first ${skipped.length} skipped records due to missing email and phone number (out of ${displayCount} total)`
              : 'Records skipped due to missing email and phone number'
            }
          </p>
        </div>
        {isOpen ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
      </button>

      {isOpen && (
        <div className="mt-4 overflow-auto max-h-[300px] border border-red-100 rounded-md">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-red-50/50 border-b border-red-100 sticky top-0 z-10">
              <tr>
                <th className="p-3 font-semibold text-red-900">Reason</th>
                <th className="p-3 font-semibold text-red-900">Original Row Data</th>
              </tr>
            </thead>
            <tbody>
              {skipped.map((item, index) => (
                <tr key={index} className="border-b border-red-50/30 hover:bg-red-50/10">
                  <td className="p-3 align-top whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      {item.reason}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs text-gray-600">
                    <pre className="whitespace-pre-wrap word-break-all max-w-[800px]">
                      {JSON.stringify(item.raw, null, 2)}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
