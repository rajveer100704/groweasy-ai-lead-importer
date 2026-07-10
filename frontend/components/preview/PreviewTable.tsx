import React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';

interface PreviewTableProps {
  headers: string[];
  rows: Record<string, string>[];
  fileName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function PreviewTable({
  headers,
  rows,
  fileName,
  onCancel,
  onConfirm,
}: PreviewTableProps) {
  // Show first 20 records
  const displayRows = rows.slice(0, 20);

  const columnHelper = createColumnHelper<Record<string, string>>();
  const columns = headers.map((header) =>
    columnHelper.accessor((row) => row[header] || '', {
      id: header,
      header: () => <span className="font-semibold text-gray-700">{header}</span>,
      cell: (info) => <span className="text-gray-600 block truncate max-w-[200px]">{info.getValue()}</span>,
    })
  );

  const table = useReactTable({
    data: displayRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6 w-full max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">{fileName}</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Previewing first 20 rows of {rows.length} total rows
          </p>
        </div>
      </div>

      <div className="overflow-auto max-h-[400px] border border-gray-100 rounded-md">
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

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 border border-gray-200 rounded-md transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 text-sm font-medium text-white bg-[#3eb489] hover:bg-[#329873] rounded-md shadow-sm transition-colors"
        >
          Import Leads
        </button>
      </div>
    </div>
  );
}
