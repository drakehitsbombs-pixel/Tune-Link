/**
 * File validation utility for secure file uploads.
 * Validates file type, extension, and size before upload.
 */

export const ALLOWED_FILE_TYPES = {
  intake: {
    extensions: ['.txt', '.csv', '.png', '.jpg', '.jpeg', '.pdf', '.wav', '.mp3', '.m4a'],
    mimes: [
      'text/plain',
      'text/csv',
      'image/png',
      'image/jpeg',
      'application/pdf',
      'audio/wav',
      'audio/mpeg',
      'audio/mp4',
      'audio/x-m4a',
    ],
    maxSize: 10 * 1024 * 1024, // 10MB
  },
  preset: {
    extensions: ['.txt', '.csv', '.json'],
    mimes: ['text/plain', 'text/csv', 'application/json'],
    maxSize: 1 * 1024 * 1024, // 1MB
  },
  screenshot: {
    extensions: ['.png', '.jpg', '.jpeg', '.webp'],
    mimes: ['image/png', 'image/jpeg', 'image/webp'],
    maxSize: 5 * 1024 * 1024, // 5MB
  },
} as const;

export type FileUploadType = keyof typeof ALLOWED_FILE_TYPES;

export interface FileValidationError {
  type: 'extension' | 'mime' | 'size';
  message: string;
}

export interface FileValidationResult {
  valid: boolean;
  error?: FileValidationError;
}

/**
 * Validates a file against the allowed types for a specific upload context.
 */
export function validateFile(
  file: File,
  type: FileUploadType
): FileValidationResult {
  const config = ALLOWED_FILE_TYPES[type];
  const allowedExtensions = config.extensions as readonly string[];
  const allowedMimes = config.mimes as readonly string[];

  // Get and validate extension
  const nameParts = file.name.split('.');
  const ext = nameParts.length > 1 ? '.' + nameParts.pop()?.toLowerCase() : '';

  if (!ext || !allowedExtensions.includes(ext)) {
    return {
      valid: false,
      error: {
        type: 'extension',
        message: `Invalid file type. Allowed: ${allowedExtensions.join(', ')}`,
      },
    };
  }

  // Validate MIME type (browser-provided, but still a useful check)
  if (file.type && !allowedMimes.includes(file.type)) {
    // Allow empty mime types (some browsers don't set it)
    if (file.type !== '') {
      return {
        valid: false,
        error: {
          type: 'mime',
          message: `Invalid file format: ${file.type}`,
        },
      };
    }
  }

  // Validate size
  if (file.size > config.maxSize) {
    const maxMB = config.maxSize / (1024 * 1024);
    return {
      valid: false,
      error: {
        type: 'size',
        message: `File too large. Maximum size: ${maxMB}MB`,
      },
    };
  }

  return { valid: true };
}

/**
 * Returns human-readable list of allowed extensions for a file type.
 */
export function getAllowedExtensions(type: FileUploadType): string {
  return ALLOWED_FILE_TYPES[type].extensions.join(', ');
}

/**
 * Returns maximum file size in MB for a file type.
 */
export function getMaxFileSizeMB(type: FileUploadType): number {
  return ALLOWED_FILE_TYPES[type].maxSize / (1024 * 1024);
}
