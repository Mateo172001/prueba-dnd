'use client';

import { useCallback } from 'react';
import { Upload } from 'lucide-react';

interface FileUploadZoneProps {
  onFilesSelected: (files: FileList) => void;
  accept?: string;
  disabled?: boolean;
}

export function FileUploadZone({ 
  onFilesSelected, 
  accept = '.pdf',
  disabled = false 
}: FileUploadZoneProps) {
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      onFilesSelected(files);
    }
  }, [onFilesSelected, disabled]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
      // Reset input para permitir seleccionar el mismo archivo
      e.target.value = '';
    }
  }, [onFilesSelected]);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={`
        relative border-2 border-dashed rounded-lg p-12
        transition-colors duration-200
        ${disabled 
          ? 'border-gray-200 bg-gray-50 cursor-not-allowed' 
          : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-blue-50/50 cursor-pointer'
        }
      `}
    >
      <input
        type="file"
        id="file-upload"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        onChange={handleFileInput}
        accept={accept}
        multiple
        disabled={disabled}
      />
      
      <div className="flex flex-col items-center justify-center gap-4 pointer-events-none">
        <Upload className={`w-12 h-12 ${disabled ? 'text-gray-300' : 'text-gray-400'}`} />
        
        <div className="text-center">
          <p className={`text-sm font-medium ${disabled ? 'text-gray-400' : 'text-gray-700'}`}>
            Drag and drop your files here or click to select them
          </p>
          <p className={`text-xs mt-1 ${disabled ? 'text-gray-300' : 'text-gray-500'}`}>
            Accepted files: pdf
          </p>
          <p className={`text-xs ${disabled ? 'text-gray-300' : 'text-gray-500'}`}>
            Max files allowed.
          </p>
        </div>
      </div>
    </div>
  );
}

