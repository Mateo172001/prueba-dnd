import * as Yup from 'yup';

export const MAX_FILES = 5;
export const MIN_FILES = 1;
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const fileUploadSchema = Yup.object().shape({
  files: Yup.array()
    .min(MIN_FILES, `Debes subir al menos ${MIN_FILES} archivo`)
    .max(MAX_FILES, `No puedes subir más de ${MAX_FILES} archivos`)
    .required('Debes subir al menos un archivo'),
});

export interface FileUploadFormValues {
  files: Array<{ id: string; name: string; size: number; state: string }>;
}

