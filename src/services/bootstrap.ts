import { isApiEnabled } from './apiClient';
import { courseService } from './courseService';
import { userService } from './userService';
import { inscripcionService } from './inscripcionService';
import { certificateService } from './certificateService';

export interface BootstrapResult {
  ok: boolean;
  errors: string[];
}

/**
 * Sincroniza al arranque los datos que los servicios exponen de forma
 * síncrona (cursos, usuarios, inscripciones y constancias) desde D1 hacia
 * la caché de localStorage.
 *
 * Los recursos y el contenido de los cursos se consultan de forma asíncrona
 * directamente desde el backend, por lo que no requieren bootstrap.
 */
export const bootstrapApiData = async (): Promise<BootstrapResult> => {
  if (!isApiEnabled()) {
    return { ok: true, errors: [] };
  }

  const results = await Promise.allSettled([
    courseService.refreshFromApi(),
    userService.refreshFromApi(),
    inscripcionService.refreshFromApi(),
    certificateService.refreshFromApi(),
  ]);

  const errors = results
    .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
    .map((result) =>
      result.reason instanceof Error ? result.reason.message : String(result.reason),
    );

  if (errors.length > 0) {
    // No se bloquea la aplicación: cada servicio conserva su caché local.
    console.warn('[EDUNOVA] No se pudieron sincronizar algunos datos:', errors);
  }

  return { ok: errors.length === 0, errors };
};
