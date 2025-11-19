/**
 * Simulación de API para envío de archivos
 */

export interface UploadResponse {
  success: boolean;
  message: string;
  data?: {
    uploadId: string;
    filesUploaded: number;
    timestamp: string;
    files: Array<{
      id: string;
      name: string;
      size: number;
      tag: string;
      url: string;
    }>;
  };
  error?: string;
}

export async function submitFiles(
  files: Array<{ id: string; name: string; size: number; type: string }>,
  tags: { [fileId: string]: string }
): Promise<UploadResponse> {
  // Simular latencia de red (500ms - 2s)
  const delay = Math.random() * 1500 + 500;
  await new Promise((resolve) => setTimeout(resolve, delay));

  // Simular un 10% de probabilidad de error (para testing)
  if (Math.random() < 0.1) {
    return {
      success: false,
      message: 'Error al procesar los archivos',
      error: 'El servidor no pudo procesar tu solicitud. Por favor, intenta nuevamente.',
    };
  }

  // Respuesta exitosa
  return {
    success: true,
    message: `${files.length} archivo(s) subido(s) exitosamente`,
    data: {
      uploadId: `upload_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      filesUploaded: files.length,
      timestamp: new Date().toISOString(),
      files: files.map((file) => ({
        id: file.id,
        name: file.name,
        size: file.size,
        tag: tags[file.id] || 'sin categoría',
        url: `/uploads/${file.id}/${encodeURIComponent(file.name)}`,
      })),
    },
  };
}

