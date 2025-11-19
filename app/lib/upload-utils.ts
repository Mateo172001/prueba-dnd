/**
 * Utilidades para subida de archivos con control de concurrencia
 * Usa la función limitConcurrency de file-processing.ts
 */

import { limitConcurrency } from './file-processing';

export interface UploadTask {
  fileId: string;
  fileName: string;
  file: File;
}

export interface UploadResult {
  fileId: string;
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Simula la subida de un archivo individual al servidor
 * En producción, esto haría un fetch real con FormData
 */
async function uploadSingleFile(file: File, fileId: string): Promise<UploadResult> {
  // Simular latencia de red variable
  const delay = Math.random() * 2000 + 1000; // 1-3 segundos
  await new Promise(resolve => setTimeout(resolve, delay));

  // Simular 5% de probabilidad de error
  if (Math.random() < 0.05) {
    return {
      fileId,
      success: false,
      error: `Error al subir ${file.name}`,
    };
  }

  // Simular respuesta exitosa
  return {
    fileId,
    success: true,
    url: `/uploads/${fileId}/${encodeURIComponent(file.name)}`,
  };
}

/**
 * Sube múltiples archivos con control de concurrencia
 * 
 * @param files - Array de archivos a subir
 * @param maxConcurrent - Número máximo de subidas simultáneas (default: 3)
 * @returns Promise con los resultados de todas las subidas
 * 
 * @example
 * ```typescript
 * const files = [file1, file2, file3, file4, file5];
 * const tasks = files.map(f => ({ fileId: f.id, fileName: f.name, file: f.file }));
 * 
 * // Subir máximo 2 archivos a la vez
 * const results = await uploadFilesWithConcurrency(tasks, 2);
 * 
 * results.forEach(result => {
 *   if (result.success) {
 *     console.log(`✅ Subido: ${result.url}`);
 *   } else {
 *     console.error(`❌ Error: ${result.error}`);
 *   }
 * });
 * ```
 */
export async function uploadFilesWithConcurrency(
  uploadTasks: UploadTask[],
  maxConcurrent: number = 3
): Promise<UploadResult[]> {
  // Crear array de funciones que retornan promesas
  const tasks = uploadTasks.map(task => 
    () => uploadSingleFile(task.file, task.fileId)
  );

  // Usar limitConcurrency para controlar la concurrencia
  return await limitConcurrency(maxConcurrent, tasks);
}

/**
 * Ejemplo de uso con progreso
 * Permite trackear el progreso de las subidas
 */
export async function uploadFilesWithProgress(
  uploadTasks: UploadTask[],
  maxConcurrent: number = 3,
  onProgress?: (completed: number, total: number) => void
): Promise<UploadResult[]> {
  let completed = 0;
  const total = uploadTasks.length;

  // Wrappear cada tarea para reportar progreso
  const tasks = uploadTasks.map(task => async () => {
    const result = await uploadSingleFile(task.file, task.fileId);
    completed++;
    onProgress?.(completed, total);
    return result;
  });

  return await limitConcurrency(maxConcurrent, tasks);
}

/**
 * Ejemplo de uso real en producción con fetch
 * (Comentado porque requiere un endpoint real)
 */
export async function uploadToServer(file: File, fileId: string): Promise<UploadResult> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileId', fileId);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
      // headers: { 'Authorization': `Bearer ${token}` } // Si requiere auth
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    return {
      fileId,
      success: true,
      url: data.url,
    };
  } catch (error) {
    return {
      fileId,
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}

