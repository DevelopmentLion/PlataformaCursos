import { Resena } from '../types/resena';
import { apiRequest, buildQuery, isApiEnabled, readField, toId } from './apiClient';

const RESENAS_STORAGE_KEY = 'resenas';

const now = (): string => new Date().toISOString();

const generarId = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const rawRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

const normalizarCalificacion = (value: unknown): number => {
  const numero = Math.round(Number(value ?? 0));
  return Math.min(5, Math.max(1, Number.isFinite(numero) ? numero : 1));
};

/** Convierte una respuesta del backend o un registro local al tipo Resena. */
export const normalizeResena = (raw: unknown): Resena => {
  const item = rawRecord(raw);
  const fechaCreacion = readField<string>(item, 'fechaCreacion', 'fecha_creacion');
  const fechaActualizacion = readField<string>(
    item,
    'fechaActualizacion',
    'fecha_actualizacion',
  );

  return {
    id: toId(readField(item, 'id')) || generarId(),
    usuarioId: toId(readField(item, 'usuarioId', 'usuario_id')),
    cursoId: toId(readField(item, 'cursoId', 'curso_id')),
    calificacion: normalizarCalificacion(
      readField(item, 'calificacion', 'rating'),
    ),
    comentario:
      readField<string>(item, 'comentario', 'comment')?.trim() || undefined,
    nombreUsuario:
      readField<string>(item, 'nombreUsuario', 'nombre_usuario') || undefined,
    fechaCreacion: String(fechaCreacion ?? now()),
    fechaActualizacion: String(fechaActualizacion ?? now()),
  };
};

const leerLocal = (): Resena[] => {
  const stored = localStorage.getItem(RESENAS_STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.map(normalizeResena) : [];
  } catch {
    return [];
  }
};

const guardarLocal = (resenas: Resena[]): void => {
  localStorage.setItem(RESENAS_STORAGE_KEY, JSON.stringify(resenas));
};

const upsertLocal = (resena: Resena): void => {
  const resenas = leerLocal();
  const index = resenas.findIndex(
    (item) =>
      item.usuarioId === resena.usuarioId && item.cursoId === resena.cursoId,
  );

  if (index >= 0) {
    resenas[index] = resena;
  } else {
    resenas.push(resena);
  }

  guardarLocal(resenas);
};

/**
 * Servicio de reseñas de cursos.
 *
 * - Con API, usa los endpoints `/resenas` y `/cursos/:cursoId/resenas`.
 * - Sin API, guarda las reseñas en localStorage para que el progreso local
 *   también pueda exigirlas como requisito de finalización.
 */
export const resenaService = {
  getByUsuarioYCurso: async (
    usuarioId: string,
    cursoId: string,
  ): Promise<Resena | null> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>(
        `/resenas${buildQuery({ usuarioId, cursoId })}`,
      );
      const rows = Array.isArray(data) ? data.map(normalizeResena) : [];
      return rows[0] ?? null;
    }

    return (
      leerLocal().find(
        (resena) =>
          resena.usuarioId === usuarioId && resena.cursoId === cursoId,
      ) ?? null
    );
  },

  getByUsuario: async (usuarioId: string): Promise<Resena[]> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>(
        `/usuarios/${usuarioId}/resenas`,
      );
      return Array.isArray(data) ? data.map(normalizeResena) : [];
    }

    return leerLocal().filter((resena) => resena.usuarioId === usuarioId);
  },

  /** Crea o actualiza la reseña del usuario para el curso indicado. */
  guardar: async (
    usuarioId: string,
    cursoId: string,
    calificacion: number,
    comentario?: string,
  ): Promise<Resena> => {
    const estrellas = Math.round(calificacion);
    if (!Number.isFinite(estrellas) || estrellas < 1 || estrellas > 5) {
      throw new Error('La calificación debe estar entre 1 y 5 estrellas.');
    }

    const comentarioLimpio = comentario?.trim() || null;

    if (isApiEnabled()) {
      const saved = await apiRequest<unknown>(
        `/cursos/${cursoId}/resenas`,
        {
          method: 'POST',
          body: {
            usuarioId,
            calificacion: estrellas,
            comentario: comentarioLimpio,
          },
        },
      );
      const normalized = normalizeResena(saved);
      upsertLocal(normalized);
      return normalized;
    }

    const resenas = leerLocal();
    const index = resenas.findIndex(
      (resena) =>
        resena.usuarioId === usuarioId && resena.cursoId === cursoId,
    );
    const existente = index >= 0 ? resenas[index] : undefined;

    const guardada: Resena = {
      id: existente?.id ?? generarId(),
      usuarioId,
      cursoId,
      calificacion: estrellas,
      comentario: comentarioLimpio ?? undefined,
      nombreUsuario: existente?.nombreUsuario,
      fechaCreacion: existente?.fechaCreacion ?? now(),
      fechaActualizacion: now(),
    };

    if (index >= 0) {
      resenas[index] = guardada;
    } else {
      resenas.push(guardada);
    }

    guardarLocal(resenas);
    return guardada;
  },
};
