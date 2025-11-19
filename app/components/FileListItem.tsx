'use client';

import { FileDescriptor } from '@/app/lib/file-processing';
import { FileText, Trash2, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface FileListItemProps {
  file: FileDescriptor;
  onCancel?: (id: string) => void;
  onDelete: (id: string) => void;
  tags?: string;
  onTagsChange?: (id: string, tags: string) => void;
  createdAt: string;
  createdBy: string;
}

export function FileListItem({ 
  file, 
  onCancel, 
  onDelete,
  tags = '',
  onTagsChange,
  createdAt,
  createdBy
}: FileListItemProps) {
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStateIcon = () => {
    switch (file.state) {
      case 'uploading':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'done':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <FileText className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStateColor = () => {
    switch (file.state) {
      case 'uploading':
        return 'bg-blue-50/30';
      case 'done':
        return 'bg-green-50/30';
      case 'error':
        return 'bg-red-50/30';
      default:
        return 'bg-white';
    }
  };

  return (
    <div className={`border-b border-gray-200 last:border-b-0 transition-all ${getStateColor()}`}>
      <div className="grid grid-cols-[50px_minmax(200px,1fr)_120px_150px_110px_150px] gap-3 px-4 py-3 items-center">
        {/* Columna de acciones (delete/cancel) */}
        <div className="flex items-center justify-center">
          {file.state === 'uploading' && onCancel ? (
            <button
              onClick={() => onCancel(file.id)}
              className="p-1 hover:bg-red-100 rounded transition-colors text-red-600"
              title="Cancelar subida"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => onDelete(file.id)}
              className="p-1 hover:bg-red-100 rounded transition-colors text-red-600"
              title="Eliminar archivo"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nombre del archivo */}
        <div className="flex items-center gap-2 min-w-0">
          {getStateIcon()}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-gray-900 truncate">
              {file.name}
            </p>
            {file.state === 'error' && 'error' in file && file.error && (
              <p className="text-xs text-red-600 mt-0.5">{file.error}</p>
            )}
            <p className="text-xs text-gray-500 mt-0.5">
              Tamaño: {formatFileSize(file.size)}
            </p>
          </div>
        </div>

        {/* Mime Type */}
        <div className="text-sm text-gray-600 truncate">
          {file.type || 'application/pdf'}
        </div>

        {/* Tags */}
        <div>
          <select
            value={tags}
            onChange={(e) => onTagsChange?.(file.id, e.target.value)}
            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
            disabled={file.state === 'uploading'}
          >
            <option value="">Seleccionar...</option>
            <option value="important">Importante</option>
            <option value="draft">Borrador</option>
            <option value="final">Final</option>
            <option value="review">Revisión</option>
          </select>
        </div>

        {/* Created At */}
        <div className="text-sm text-gray-600">
          {createdAt}
        </div>

        {/* Created By */}
        <div className="flex items-center gap-2 text-sm text-gray-600 min-w-0">
          <span className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center text-xs font-medium shrink-0">
            {createdBy.charAt(0).toUpperCase()}
          </span>
          <span className="truncate">{createdBy}</span>
        </div>
      </div>

      {/* Barra de progreso */}
      {file.state === 'uploading' && (
        <div className="px-4 pb-3">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1.5">
            <span>Subiendo...</span>
            <span>{file.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-500 h-full transition-all duration-300 rounded-full"
              style={{ width: `${file.progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

