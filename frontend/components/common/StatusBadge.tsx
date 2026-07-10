import React from 'react';

interface StatusBadgeProps {
  status: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE' | '';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (!status) {
    return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">Unknown</span>;
  }

  const styles = {
    GOOD_LEAD_FOLLOW_UP: 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20',
    DID_NOT_CONNECT: 'bg-gray-50 text-gray-600 ring-1 ring-inset ring-gray-500/10',
    BAD_LEAD: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/10',
    SALE_DONE: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-700/10',
  };

  const labels = {
    GOOD_LEAD_FOLLOW_UP: 'Follow Up',
    DID_NOT_CONNECT: 'Not Connected',
    BAD_LEAD: 'Bad Lead',
    SALE_DONE: 'Sale Done',
  };

  return (
    <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}
