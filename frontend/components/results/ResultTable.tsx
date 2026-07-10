import React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import { CRMRecord } from '../../types';
import { StatusBadge } from '../common/StatusBadge';

interface ResultTableProps {
  records: CRMRecord[];
}

export function ResultTable({ records }: ResultTableProps) {
  const columnHelper = createColumnHelper<CRMRecord>();

  const columns = [
    columnHelper.accessor('name', {
      header: () => <span className="font-semibold text-gray-700">Name</span>,
      cell: (info) => <span className="text-gray-900 font-medium">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('email', {
      header: () => <span className="font-semibold text-gray-700">Email</span>,
      cell: (info) => <span className="text-gray-600">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor((row) => `${row.country_code}${row.mobile_without_country_code}`, {
      id: 'phone',
      header: () => <span className="font-semibold text-gray-700">Phone</span>,
      cell: (info) => <span className="text-gray-600">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('company', {
      header: () => <span className="font-semibold text-gray-700">Company</span>,
      cell: (info) => <span className="text-gray-600">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('city', {
      header: () => <span className="font-semibold text-gray-700">City</span>,
      cell: (info) => <span className="text-gray-600">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('crm_status', {
      header: () => <span className="font-semibold text-gray-700">Status</span>,
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
    columnHelper.accessor('data_source', {
      header: () => <span className="font-semibold text-gray-700">Source</span>,
      cell: (info) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
          {info.getValue() || 'Other'}
        </span>
      ),
    }),
    columnHelper.accessor('crm_note', {
      header: () => <span className="font-semibold text-gray-700">Note</span>,
      cell: (info) => <span className="text-gray-500 block truncate max-w-[200px]" title={info.getValue()}>{info.getValue() || '-'}</span>,
    }),
  ];

  const table = useReactTable({
    data: records,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6 w-full max-w-7xl mx-auto overflow-hidden">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-gray-900">Extracted CRM Leads</h3>
      </div>
      
      {records.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-200 rounded-md">
          <p className="text-sm text-gray-500">No records were imported successfully.</p>
        </div>
      ) : (
        <div className="overflow-auto max-h-[500px] border border-gray-100 rounded-md">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="sticky top-0 bg-gray-50 z-10 border-b border-gray-100">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="p-3 whitespace-nowrap">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="p-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
