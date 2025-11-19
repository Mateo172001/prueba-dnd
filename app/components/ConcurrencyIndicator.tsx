'use client';

import { Activity } from 'lucide-react';

interface ConcurrencyIndicatorProps {
  poolSize: number;
  activeUploads: number;
}

export function ConcurrencyIndicator({ poolSize, activeUploads }: ConcurrencyIndicatorProps) {
  return (
    <div className="flex items-center gap-3 p-3 bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
      <Activity className="w-5 h-5 text-blue-600" />
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-medium text-gray-700">
            Control de Concurrencia (Pool)
          </span>
          <span className="text-xs font-semibold text-blue-600">
            {activeUploads} / {poolSize} slots
          </span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: poolSize }).map((_, index) => (
            <div
              key={index}
              className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                index < activeUploads
                  ? 'bg-blue-500 animate-pulse'
                  : 'bg-gray-200'
              }`}
              title={index < activeUploads ? 'Slot ocupado' : 'Slot disponible'}
            />
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-1.5">
          {activeUploads === 0
            ? 'Todos los slots disponibles'
            : activeUploads === poolSize
            ? '⚡ Pool completo - Máxima concurrencia'
            : `${poolSize - activeUploads} slot(s) disponible(s)`}
        </p>
      </div>
    </div>
  );
}

