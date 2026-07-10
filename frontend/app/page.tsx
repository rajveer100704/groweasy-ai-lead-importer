'use client';

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ImportWorkflow } from '@/components/ImportWorkflow';

const queryClient = new QueryClient();

export default function Home() {
  return (
    <QueryClientProvider client={queryClient}>
      <main className="min-h-screen bg-gray-50/50">
        <header className="border-b border-gray-100 bg-white sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-[#294744] flex items-center justify-center text-white font-bold text-lg">
                G
              </div>
              <span className="font-bold text-gray-900 tracking-tight text-lg">
                GrowEasy <span className="text-[#3eb489] font-medium">Smart Import</span>
              </span>
            </div>
            <div className="text-xs text-gray-400 font-medium">
              External Lead Ingestion Engine
            </div>
          </div>
        </header>

        <ImportWorkflow />
      </main>
    </QueryClientProvider>
  );
}
