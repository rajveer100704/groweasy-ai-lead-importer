import React from 'react';
import { motion } from 'framer-motion';

interface ImportProgressProps {
  currentStep: number;
}

export function ImportProgress({ currentStep }: ImportProgressProps) {
  const steps = [
    { label: 'Parsing CSV file', description: 'Reading records' },
    { label: 'Preparing Lead records', description: 'Formatting values' },
    { label: 'Extracting CRM fields', description: 'Gemini semantic mapping' },
    { label: 'Finalizing Import', description: 'Applying validation' },
  ];

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-8 max-w-md mx-auto text-center">
      <div className="flex flex-col items-center justify-center mb-6">
        {/* Animated pulse loading ring */}
        <div className="relative flex items-center justify-center w-16 h-16">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-100 opacity-75 animate-ping"></span>
          <div className="relative w-12 h-12 rounded-full bg-[#3eb489] flex items-center justify-center">
            <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mt-4">Extracting CRM Fields...</h2>
        <p className="text-sm text-gray-500 mt-1">AI is parsing your leads. This may take a few seconds.</p>
      </div>

      <div className="text-left space-y-4 max-w-xs mx-auto">
        {steps.map((step, index) => {
          const isCompleted = currentStep > index + 1;
          const isActive = currentStep === index + 1;
          
          return (
            <div key={index} className="flex items-start">
              <div className="flex-shrink-0 mt-0.5">
                {isCompleted ? (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                ) : isActive ? (
                  <div className="w-5 h-5 rounded-full border-2 border-[#3eb489] flex items-center justify-center">
                    <span className="w-2 h-2 rounded-full bg-[#3eb489] animate-pulse"></span>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full border-2 border-gray-200"></div>
                )}
              </div>
              <div className="ml-3">
                <p className={`text-sm font-medium ${isActive ? 'text-gray-900' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>
                  {step.label}
                </p>
                <p className="text-xs text-gray-400">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
