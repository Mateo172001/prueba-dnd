'use client';

import { useState, useCallback, useRef } from 'react';
import { FileDescriptor, limitConcurrency } from '@/app/lib/file-processing';

interface UploadProgress {
  [fileId: string]: number;
}

interface AbortControllers {
  [fileId: string]: AbortController;
}

export function useFileUpload(maxConcurrentUploads: number = 3) {
  const [files, setFiles] = useState<FileDescriptor[]>([]);
  const abortControllersRef = useRef<AbortControllers>({});

  /**
   * Simula la subida de un archivo con progreso
   * En producción, esto sería una llamada real a fetch con AbortController
   */
  const uploadFile = useCallback(
    (fileId: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        // Crear AbortController para este archivo
        const controller = new AbortController();
        abortControllersRef.current[fileId] = controller;

        let progress = 0;
        const interval = setInterval(() => {
          // Verificar si fue cancelado
          if (controller.signal.aborted) {
            clearInterval(interval);
            reject(new Error('Upload cancelled'));
            return;
          }

          progress += Math.random() * 15; // Incremento aleatorio para simular variabilidad

          if (progress >= 100) {
            progress = 100;
            clearInterval(interval);

            // Actualizar a 'done'
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId
                  ? ({ id: f.id, name: f.name, size: f.size, type: f.type, state: 'done' } as FileDescriptor)
                  : f
              )
            );

            // Limpiar el AbortController
            delete abortControllersRef.current[fileId];
            resolve();
          } else {
            // Actualizar progreso
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileId
                  ? ({
                      id: f.id,
                      name: f.name,
                      size: f.size,
                      type: f.type,
                      state: 'uploading',
                      progress: Math.round(progress),
                    } as FileDescriptor)
                  : f
              )
            );
          }
        }, 300); // Actualizar cada 300ms

        // Manejar cancelación
        controller.signal.addEventListener('abort', () => {
          clearInterval(interval);
        });
      });
    },
    []
  );

  /**
   * Cancela la subida de un archivo usando AbortController
   */
  const cancelUpload = useCallback((fileId: string) => {
    const controller = abortControllersRef.current[fileId];
    if (controller) {
      controller.abort();
      
      // Actualizar estado a 'error'
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId
            ? ({
                id: f.id,
                name: f.name,
                size: f.size,
                type: f.type,
                state: 'error',
                error: 'Subida cancelada por el usuario',
              } as FileDescriptor)
            : f
        )
      );

      delete abortControllersRef.current[fileId];
    }
  }, []);

  /**
   * Elimina un archivo de la lista
   */
  const deleteFile = useCallback((fileId: string) => {
    // Si está subiendo, cancelar primero
    const controller = abortControllersRef.current[fileId];
    if (controller) {
      controller.abort();
      delete abortControllersRef.current[fileId];
    }

    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  }, []);

  /**
   * Agrega archivos a la lista e inicia la subida con control de concurrencia
   */
  const addFiles = useCallback(
    async (newFiles: FileDescriptor[]) => {
      setFiles((prev) => [...prev, ...newFiles]);

      // Crear tareas de subida
      const uploadTasks = newFiles.map((file) => () => uploadFile(file.id));

      // Usar limitConcurrency para controlar el pool de subidas simultáneas
      try {
        await limitConcurrency(maxConcurrentUploads, uploadTasks);
      } catch (error) {
        // Los errores individuales ya se manejan en uploadFile
        console.error('Error en el proceso de subida:', error);
      }
    },
    [uploadFile, maxConcurrentUploads]
  );

  /**
   * Limpia todos los archivos
   */
  const clearFiles = useCallback(() => {
    // Cancelar todas las subidas en progreso
    Object.values(abortControllersRef.current).forEach((controller) => {
      controller.abort();
    });
    abortControllersRef.current = {};
    setFiles([]);
  }, []);

  return {
    files,
    addFiles,
    cancelUpload,
    deleteFile,
    clearFiles,
    setFiles,
  };
}

