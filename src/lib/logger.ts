/**
 * Environment-aware logging utility.
 * Only logs to console in development mode.
 * In production, errors are silently handled (extend to send to monitoring service).
 */

const isDev = import.meta.env.DEV;

export const logger = {
  error: (context: string, error: unknown) => {
    if (isDev) {
      console.error(`[${context}]`, error);
    }
    // In production, you could send to a monitoring service here
    // e.g., Sentry, LogRocket, etc.
  },
  
  warn: (context: string, message: string) => {
    if (isDev) {
      console.warn(`[${context}]`, message);
    }
  },
  
  info: (context: string, message: string) => {
    if (isDev) {
      console.info(`[${context}]`, message);
    }
  },
};
