import React, { useCallback, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '../../lib/utils';

interface DropZoneProps {
  onFileDrop: (file: File) => void;
  error?: string | null;
}

export function DropZone({ onFileDrop, error }: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      onFileDrop(files[0]);
    }
  }, [onFileDrop]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      onFileDrop(files[0]);
    }
  }, [onFileDrop]);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-150",
        isDragActive
          ? "border-emerald-500 bg-emerald-50/50"
          : error
            ? "border-red-300 bg-red-50/30"
            : "border-gray-300 hover:bg-gray-50/50"
      )}
    >
      <label className="flex flex-col items-center justify-center w-full h-full text-center px-4 cursor-pointer">
        <UploadCloud className={cn("w-10 h-10 mb-3", error ? "text-red-400" : "text-gray-400")} />
        <p className="mb-2 text-sm text-gray-500 font-medium">
          <span className="text-[#3eb489] hover:underline">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-gray-400">Supported format: .csv (Max 10MB)</p>
        
        {error && (
          <p className="mt-2 text-sm text-red-600 font-medium">{error}</p>
        )}
        
        <input
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleFileInputChange}
        />
      </label>
    </div>
  );
}
