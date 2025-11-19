// ==========================================
// 1. Modelado de tipos (TypeScript)
// ==========================================

type FileState = 'idle' | 'uploading' | 'done' | 'error';

// Propiedades comunes a todos los estados
interface BaseFileDescriptor {
  id: string;
  name: string;
  size: number;
  type: string;
}

// Estado Idle: No hay progreso
interface IdleFileDescriptor extends BaseFileDescriptor {
  state: 'idle';
}

// Estado Uploading: Progreso es obligatorio (o al menos permitido)
interface UploadingFileDescriptor extends BaseFileDescriptor {
  state: 'uploading';
  progress: number; // 0 a 100
}

// Estado Done: No hay progreso (proceso finalizado)
interface DoneFileDescriptor extends BaseFileDescriptor {
  state: 'done';
}

// Estado Error: No hay progreso, podría haber un mensaje de error opcional
interface ErrorFileDescriptor extends BaseFileDescriptor {
  state: 'error';
  error?: string;
}

export type FileDescriptor = 
  | IdleFileDescriptor 
  | UploadingFileDescriptor 
  | DoneFileDescriptor 
  | ErrorFileDescriptor;


// ==========================================
// 2. Función Genérica: mapFilesToDescriptors
// ==========================================

/**
 * Convierte una lista de archivos a descriptores, eliminando duplicados
 * y generando IDs únicos.
 */
export function mapFilesToDescriptors(files: FileList | File[]): FileDescriptor[] {
  // a. Deducir el tipo de entrada: Array.from maneja tanto FileList (iterable) como File[]
  const fileArray = Array.from(files);
  
  // Map para mantener unicidad por name + size
  // Usamos Map para preservar el orden de inserción del primero encontrado
  const uniqueFilesMap = new Map<string, File>();

  for (const file of fileArray) {
    // b. Elimine duplicados por name+size
    const key = `${file.name}-${file.size}`;
    
    if (!uniqueFilesMap.has(key)) {
      uniqueFilesMap.set(key, file);
    }
  }

  // Convertimos los valores únicos a descriptores
  return Array.from(uniqueFilesMap.values()).map((file) => ({
    // c. Genere un id estable (random UUID)
    // Nota: Usamos crypto.randomUUID() nativo del navegador/node moderno
    // Si el entorno es antiguo, se requeriría un polyfill o librería 'uuid'
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : generateFallbackUUID(),
    name: file.name,
    size: file.size,
    type: file.type,
    state: 'idle', // Estado inicial
    // 'progress' no se define aquí porque el estado es 'idle' (Type safe!)
  }));
}

// Fallback simple por si crypto.randomUUID no está disponible (opcional)
function generateFallbackUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}


// ==========================================
// 3. Control básico de concurrencia
// ==========================================

/**
 * Ejecuta tareas asíncronas con un límite máximo de concurrencia.
 * Garantiza que el orden de los resultados coincida con el orden de las tareas de entrada.
 */
export async function limitConcurrency<T>(
  pool: number, 
  tasks: (() => Promise<T>)[]
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let currentIndex = 0;

  // Worker: toma tareas del índice global hasta que no queden
  const worker = async () => {
    while (currentIndex < tasks.length) {
      const index = currentIndex;
      currentIndex++; // Incremento atómico en el hilo principal (JS es single-threaded event loop)

      const task = tasks[index];
      
      try {
        // a. Ejecución de tareas asíncronas
        const result = await task();
        results[index] = result;
      } catch (error) {
        // Manejo de errores: dependerá de la política deseada.
        // Aquí propagamos el error, lo que detendrá Promise.all
        throw error;
      }
    }
  };

  // b. Límite máximo de pool (creamos tantos workers como el pool permita o tareas existan)
  const workersCount = Math.min(pool, tasks.length);
  const workers = Array.from({ length: workersCount }, () => worker());

  await Promise.all(workers);

  return results;
}

