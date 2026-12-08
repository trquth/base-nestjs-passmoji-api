export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SuccessEnvelope<T> {
  success: true;
  data: T;
  message: string;
  meta?: PageMeta;
  timestamp: string;
}

/**
 * The success envelope. `message` is the body's own `message` when it has one
 * (e.g. "Token settings saved."), otherwise "OK". The body is kept whole under `data`.
 */
export function envelope<T>(data: T, meta?: PageMeta): SuccessEnvelope<T> {
  const own =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as { message?: unknown }).message
      : undefined;
  return {
    success: true,
    data,
    message: typeof own === 'string' ? own : 'OK',
    ...(meta ? { meta } : {}),
    timestamp: new Date().toISOString(),
  };
}
