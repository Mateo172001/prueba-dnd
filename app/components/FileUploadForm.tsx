'use client';

import { useFormik } from 'formik';
import { useState } from 'react';
import { FileUploadZone } from './FileUploadZone';
import { FileListItem } from './FileListItem';
import { ConcurrencyIndicator } from './ConcurrencyIndicator';
import { useFileUpload } from '../hooks/useFileUpload';
import { mapFilesToDescriptors } from '../lib/file-processing';
import { fileUploadSchema, MAX_FILES, MAX_FILE_SIZE, FileUploadFormValues } from '../lib/validation';
import { submitFiles } from '../lib/api';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface FileTags {
  [fileId: string]: string;
}

export function FileUploadForm() {
  // Pool de concurrencia: máximo 3 archivos subiendo simultáneamente
  const CONCURRENT_UPLOADS = 3;
  const { files, addFiles, cancelUpload, deleteFile, clearFiles } = useFileUpload(CONCURRENT_UPLOADS);
  const [fileTags, setFileTags] = useState<FileTags>({});
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const formik = useFormik<FileUploadFormValues>({
    initialValues: {
      files: [],
    },
    validationSchema: fileUploadSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      // Validación adicional: todos los archivos deben estar 'done'
      const allFilesDone = files.every((file) => file.state === 'done');
      
      if (!allFilesDone) {
        setSubmitStatus('error');
        setErrorMessage('Todos los archivos deben completar la subida antes de enviar');
        setSuccessMessage('');
        return;
      }

      // Validar que haya archivos
      if (files.length === 0) {
        setSubmitStatus('error');
        setErrorMessage('Debes subir al menos un archivo');
        setSuccessMessage('');
        return;
      }

      // Iniciar estado de carga
      setSubmitStatus('loading');
      setErrorMessage('');
      setSuccessMessage('');

      try {
        const response = await submitFiles(
          files.map(f => ({
            id: f.id,
            name: f.name,
            size: f.size,
            type: f.type,
          })),
          fileTags
        );

        if (response.success && response.data) {
          // Éxito
          setSubmitStatus('success');
          setSuccessMessage(response.message);
          
          console.log('✅ Respuesta del servidor:', {
            uploadId: response.data.uploadId,
            filesUploaded: response.data.filesUploaded,
            timestamp: response.data.timestamp,
            files: response.data.files,
          });

          // Limpiar formulario después de 3 segundos
          setTimeout(() => {
            clearFiles();
            formik.resetForm();
            setFileTags({});
            setSubmitStatus('idle');
            setSuccessMessage('');
          }, 3000);
        } else {
          // Error del servidor
          setSubmitStatus('error');
          setErrorMessage(response.error || 'Error desconocido al enviar los archivos');
        }
      } catch (error) {
        // Error de red u otro error
        setSubmitStatus('error');
        setErrorMessage(
          error instanceof Error 
            ? error.message 
            : 'Error de conexión. Por favor, verifica tu conexión a internet.'
        );
        console.error('❌ Error al enviar archivos:', error);
      }
    },
  });

  const handleFilesSelected = (fileList: FileList) => {
    // Validar tamaño de archivos
    const invalidFiles: string[] = [];
    const validFiles: File[] = [];

    Array.from(fileList).forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        invalidFiles.push(`${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
      } else {
        validFiles.push(file);
      }
    });

    // Mostrar error si hay archivos inválidos
    if (invalidFiles.length > 0) {
      setSubmitStatus('error');
      setErrorMessage(
        `Los siguientes archivos exceden el tamaño máximo de 5MB:\n${invalidFiles.join(', ')}`
      );
      return;
    }

    // Validar número máximo de archivos
    if (files.length + validFiles.length > MAX_FILES) {
      setSubmitStatus('error');
      setErrorMessage(`No puedes subir más de ${MAX_FILES} archivos en total`);
      return;
    }

    // Convertir archivos a descriptores
    const descriptors = mapFilesToDescriptors(validFiles);
    
    // Agregar archivos
    addFiles(descriptors);
    
    // Actualizar formik
    formik.setFieldValue('files', [...files, ...descriptors]);
    
    // Limpiar mensaje de error
    setSubmitStatus('idle');
    setErrorMessage('');
  };

  const handleDeleteFile = (fileId: string) => {
    deleteFile(fileId);
    const newFiles = files.filter((f) => f.id !== fileId);
    formik.setFieldValue('files', newFiles);
    
    // Limpiar tag asociado
    setFileTags((prev) => {
      const newTags = { ...prev };
      delete newTags[fileId];
      return newTags;
    });
  };

  const handleTagChange = (fileId: string, tag: string) => {
    setFileTags((prev) => ({
      ...prev,
      [fileId]: tag,
    }));
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">File Upload</h1>
        <p className="text-gray-600 mb-8">Sube tus archivos PDF (máximo 5 archivos, 5MB cada uno)</p>

        <form onSubmit={formik.handleSubmit} className="space-y-6">
          {/* Zona de subida de archivos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Archivos * (mín. {formik.values.files.length}/{MAX_FILES})
            </label>
            <FileUploadZone
              onFilesSelected={handleFilesSelected}
              accept=".pdf"
              disabled={files.length >= MAX_FILES}
            />
            {formik.touched.files && formik.errors.files && typeof formik.errors.files === 'string' && (
              <p className="mt-2 text-sm text-red-600">{formik.errors.files}</p>
            )}
          </div>

          {/* Lista de archivos */}
          {files.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Archivos subidos ({files.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearFiles();
                    formik.setFieldValue('files', []);
                    setFileTags({});
                  }}
                  className="text-sm text-red-600 hover:text-red-700 font-medium"
                >
                  Limpiar todo
                </button>
              </div>

              {/* Indicador de concurrencia */}
              <ConcurrencyIndicator 
                poolSize={CONCURRENT_UPLOADS}
                activeUploads={files.filter(f => f.state === 'uploading').length}
              />

              {/* Tabla de archivos */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                {/* Encabezados */}
                <div className="grid grid-cols-[50px_minmax(200px,1fr)_120px_150px_110px_150px] gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  <div className="text-center">Options</div>
                  <div>Name</div>
                  <div>Mime Type</div>
                  <div>Tags</div>
                  <div>Created At</div>
                  <div>Created By</div>
                </div>

                {/* Filas */}
                <div>
                  {files.map((file) => (
                    <FileListItem
                      key={file.id}
                      file={file}
                      onCancel={file.state === 'uploading' ? cancelUpload : undefined}
                      onDelete={handleDeleteFile}
                      tags={fileTags[file.id] || ''}
                      onTagsChange={handleTagChange}
                      createdAt={new Date().toLocaleDateString('es-ES')}
                      createdBy="User Test 4"
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mensajes de estado */}
          {submitStatus === 'error' && errorMessage && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900">Error</h3>
                <p className="text-sm text-red-700 whitespace-pre-line">{errorMessage}</p>
              </div>
            </div>
          )}

          {submitStatus === 'success' && successMessage && (
            <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-green-900">¡Éxito!</h3>
                <p className="text-sm text-green-700">{successMessage}</p>
              </div>
            </div>
          )}

          {submitStatus === 'loading' && (
            <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <Loader2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5 animate-spin" />
              <div>
                <h3 className="font-semibold text-blue-900">Enviando...</h3>
                <p className="text-sm text-blue-700">
                  Procesando {files.length} archivo(s). Por favor espera...
                </p>
              </div>
            </div>
          )}

          {/* Botón de envío */}
          <div className="flex items-center justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={() => {
                formik.resetForm();
                clearFiles();
                setFileTags({});
                setSubmitStatus('idle');
                setErrorMessage('');
                setSuccessMessage('');
              }}
              disabled={submitStatus === 'loading'}
              className={`
                px-6 py-2 rounded-lg transition-colors font-medium
                ${submitStatus === 'loading'
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-gray-700 hover:bg-gray-100'
                }
              `}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                !formik.isValid ||
                files.length === 0 ||
                files.some((f) => f.state !== 'done') ||
                submitStatus === 'loading' ||
                submitStatus === 'success'
              }
              className={`
                px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2
                ${
                  !formik.isValid ||
                  files.length === 0 ||
                  files.some((f) => f.state !== 'done') ||
                  submitStatus === 'loading' ||
                  submitStatus === 'success'
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }
              `}
            >
              {submitStatus === 'loading' && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {submitStatus === 'loading'
                ? 'Enviando...'
                : files.some((f) => f.state === 'uploading')
                ? 'Subiendo archivos...'
                : 'Enviar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

