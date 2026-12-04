/**
 * Cliente HTTP central de la aplicación.
 *
 * - Si `REACT_APP_API_URL` está definido, todas las peticiones van al backend.
 * - Si no está definido, los servicios usan localStorage como respaldo
 *   para que la aplicación siga funcionando mientras se construye el backend.
 *
 * El backend puede responder en JSON con camelCase o snake_case; cada
 * servicio se encarga de normalizar los campos.
 */

const RAW_BASE_URL = process.env.REACT_APP_API_URL || '';

export const API_BASE_URL = RAW_BASE_URL.trim().replace(/\/+$/, '');

export const isApiEnabled = (): boolean => API_BASE_URL.length > 0;

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Cuando el backend implemente autenticación con token, el frontend
  // enviará el token guardado por el login sin cambiar los servicios.
  const token = localStorage.getItem('authToken');
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body:
      body === undefined
        ? undefined
        : isFormData
        ? (body as FormData)
        : JSON.stringify(body),
  });

  const text = await response.text();
  let data: unknown;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'message' in data
        ? String((data as { message: unknown }).message)
        : `Error ${response.status} al comunicarse con el servidor`;

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

/** Construye un query string omitiendo valores vacíos. */
export const buildQuery = (params: Record<string, string | number | undefined>): string => {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== '',
  );
  if (entries.length === 0) return '';
  return `?${entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')}`;
};

/** Convierte ids numéricos o strings a string sin romper valores nulos. */
export const toId = (value: unknown): string =>
  value === undefined || value === null ? '' : String(value);

/** Lee un campo aceptando tanto camelCase como snake_case. */
export const readField = <T>(source: Record<string, unknown>, camel: string, snake?: string): T => {
  if (camel in source && source[camel] !== undefined) return source[camel] as T;
  if (snake && snake in source && source[snake] !== undefined) return source[snake] as T;
  return undefined as unknown as T;
};
