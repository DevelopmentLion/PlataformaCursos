import {
  EstadoInscripcion,
  Inscripcion,
  InscripcionProgreso,
  LeccionProgreso,
} from '../types/inscripcion';
import { apiRequest, buildQuery, isApiEnabled, readField, toId } from './apiClient';
import { courseContentService } from './courseContentService';
import { resenaService } from './resenaService';

const INSCRIPCIONES_STORAGE_KEY = 'inscripciones';
const PROGRESO_STORAGE_KEY = 'progreso_lecciones';

const SEED_DATE = '2026-01-15T10:00:00.000Z';
const COMPLETED_DATE = '2026-02-20T18:30:00.000Z';

/**
 * Datos de demostración equivalentes a los antiguos campos
 * enrolledCourses, completedCourses y progress de los usuarios.
 */
const mockInscripciones: Inscripcion[] = [
  {
    id: 'insc-1',
    usuarioId: '4',
    cursoId: '1',
    estado: 'activa',
    progreso: 45,
    fechaInscripcion: SEED_DATE,
    ultimoAcceso: '2026-02-01T10:00:00.000Z',
    fechaActualizacion: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'insc-2',
    usuarioId: '4',
    cursoId: '2',
    estado: 'activa',
    progreso: 20,
    fechaInscripcion: SEED_DATE,
    ultimoAcceso: '2026-02-01T10:00:00.000Z',
    fechaActualizacion: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'insc-3',
    usuarioId: '4',
    cursoId: '4',
    estado: 'completada',
    progreso: 100,
    fechaInscripcion: SEED_DATE,
    fechaCompletado: COMPLETED_DATE,
    ultimoAcceso: COMPLETED_DATE,
    fechaActualizacion: COMPLETED_DATE,
  },
  {
    id: 'insc-4',
    usuarioId: '5',
    cursoId: '3',
    estado: 'activa',
    progreso: 30,
    fechaInscripcion: SEED_DATE,
    ultimoAcceso: '2026-02-01T10:00:00.000Z',
    fechaActualizacion: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'insc-5',
    usuarioId: '5',
    cursoId: '1',
    estado: 'completada',
    progreso: 100,
    fechaInscripcion: SEED_DATE,
    fechaCompletado: COMPLETED_DATE,
    ultimoAcceso: COMPLETED_DATE,
    fechaActualizacion: COMPLETED_DATE,
  },
  {
    id: 'insc-6',
    usuarioId: '6',
    cursoId: '1',
    estado: 'activa',
    progreso: 80,
    fechaInscripcion: SEED_DATE,
    ultimoAcceso: '2026-02-01T10:00:00.000Z',
    fechaActualizacion: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'insc-7',
    usuarioId: '6',
    cursoId: '2',
    estado: 'activa',
    progreso: 60,
    fechaInscripcion: SEED_DATE,
    ultimoAcceso: '2026-02-01T10:00:00.000Z',
    fechaActualizacion: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'insc-8',
    usuarioId: '6',
    cursoId: '3',
    estado: 'activa',
    progreso: 45,
    fechaInscripcion: SEED_DATE,
    ultimoAcceso: '2026-02-01T10:00:00.000Z',
    fechaActualizacion: '2026-02-01T10:00:00.000Z',
  },
];

const now = (): string => new Date().toISOString();

const generarId = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const normalizarProgreso = (progreso: number): number =>
  Math.min(100, Math.max(0, Math.round(progreso)));

const ESTADOS: EstadoInscripcion[] = ['activa', 'completada', 'cancelada'];

const normalizarEstado = (value: unknown): EstadoInscripcion => {
  const estado = String(value ?? '');
  return ESTADOS.includes(estado as EstadoInscripcion)
    ? (estado as EstadoInscripcion)
    : 'activa';
};

const rawRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

const rawArray = (...values: unknown[]): unknown[] => {
  for (const value of values) {
    if (Array.isArray(value)) return value;
  }
  return [];
};

const redondearPorcentaje = (value: number): number =>
  Math.round(value * 100) / 100;

const esVerdadero = (value: unknown): boolean =>
  value === true || value === 1 || value === '1' || value === 'true';

const normalizarLeccionProgreso = (
  raw: unknown,
  index: number,
): LeccionProgreso => {
  const item = rawRecord(raw);
  const porcentajeSeccion = Number(
    readField(item, 'porcentajeSeccion', 'porcentaje_seccion') ?? 0,
  );
  const porcentajeLeccion = Number(
    readField(item, 'porcentajeLeccion', 'porcentaje_leccion') ?? 0,
  );
  const porcentajeCursoRaw = readField(
    item,
    'porcentajeCurso',
    'porcentaje_curso',
  );
  const fechaCompletado = readField<string>(
    item,
    'fechaCompletado',
    'fecha_completado',
  );

  return {
    leccionId:
      toId(
        readField(item, 'leccionId', 'leccion_id') ?? readField(item, 'id'),
      ) || `leccion-${index}`,
    seccionId: toId(readField(item, 'seccionId', 'seccion_id')),
    completado: esVerdadero(readField(item, 'completado', 'completed')),
    fechaCompletado: fechaCompletado ?? null,
    porcentajeSeccion,
    porcentajeLeccion,
    porcentajeCurso:
      porcentajeCursoRaw === undefined || porcentajeCursoRaw === null
        ? redondearPorcentaje((porcentajeSeccion * porcentajeLeccion) / 100)
        : Number(porcentajeCursoRaw),
  };
};

const normalizarProgresoDetalle = (raw: unknown): InscripcionProgreso => {
  const item = rawRecord(raw);
  const inscripcionRaw =
    readField(item, 'inscripcion', 'enrollment') ?? item;
  const leccionesRaw = rawArray(
    readField(item, 'lecciones'),
    readField(item, 'lessons'),
  );

  return {
    inscripcion: normalizeInscripcion(inscripcionRaw),
    lecciones: leccionesRaw.map((leccion, index) =>
      normalizarLeccionProgreso(leccion, index),
    ),
  };
};

/** Normaliza una respuesta del backend o un registro local al tipo Inscripcion. */
export const normalizeInscripcion = (raw: unknown): Inscripcion => {
  const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const fechaInscripcion = readField<string>(item, 'fechaInscripcion', 'fecha_inscripcion');
  const fechaActualizacion = readField<string>(
    item,
    'fechaActualizacion',
    'fecha_actualizacion',
  );

  return {
    id: toId(readField(item, 'id')),
    usuarioId: toId(readField(item, 'usuarioId', 'usuario_id')),
    cursoId: toId(readField(item, 'cursoId', 'curso_id')),
    estado: normalizarEstado(readField(item, 'estado', 'status')),
    progreso: normalizarProgreso(Number(readField(item, 'progreso', 'progress') ?? 0)),
    fechaInscripcion: String(fechaInscripcion ?? now()),
    fechaCompletado:
      readField<string>(item, 'fechaCompletado', 'fecha_completado') ?? undefined,
    ultimoAcceso: readField<string>(item, 'ultimoAcceso', 'ultimo_acceso') ?? undefined,
    fechaActualizacion: String(fechaActualizacion ?? now()),
  };
};

const leer = (): Inscripcion[] => {
  const stored = localStorage.getItem(INSCRIPCIONES_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed.map(normalizeInscripcion);
    } catch {
      // Si el contenido local está corrupto, se continúa con los valores por defecto.
    }
  }

  // En modo API los datos reales vienen del backend; no se deben sembrar mocks.
  if (isApiEnabled()) return [];

  localStorage.setItem(INSCRIPCIONES_STORAGE_KEY, JSON.stringify(mockInscripciones));
  return mockInscripciones.map((inscripcion) => ({ ...inscripcion }));
};

const guardar = (inscripciones: Inscripcion[]): void => {
  localStorage.setItem(INSCRIPCIONES_STORAGE_KEY, JSON.stringify(inscripciones));
};

const upsertLocal = (inscripcion: Inscripcion): void => {
  const inscripciones = leer();
  const index = inscripciones.findIndex((item) => item.id === inscripcion.id);
  if (index >= 0) {
    inscripciones[index] = inscripcion;
  } else {
    inscripciones.push(inscripcion);
  }
  guardar(inscripciones);
};

const aplicarProgreso = (inscripcion: Inscripcion, progreso: number): Inscripcion => {
  const valor = normalizarProgreso(progreso);
  const completada = valor === 100;

  return {
    ...inscripcion,
    progreso: valor,
    estado: completada
      ? 'completada'
      : inscripcion.estado === 'completada'
      ? 'activa'
      : inscripcion.estado,
    fechaCompletado: completada ? inscripcion.fechaCompletado || now() : undefined,
    fechaActualizacion: now(),
  };
};

type ProgresoLocalStore = Record<string, string[]>;

const leerProgresoLocal = (): ProgresoLocalStore => {
  const stored = localStorage.getItem(PROGRESO_STORAGE_KEY);
  if (!stored) return {};

  try {
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object'
      ? (parsed as ProgresoLocalStore)
      : {};
  } catch {
    return {};
  }
};

const guardarProgresoLocal = (store: ProgresoLocalStore): void => {
  localStorage.setItem(PROGRESO_STORAGE_KEY, JSON.stringify(store));
};

/**
 * Construye el progreso detallado en modo local a partir del contenido del
 * curso, las lecciones marcadas y la reseña obligatoria. El progreso solo
 * llega a 100 cuando todas las lecciones están completadas y el alumno dejó
 * su reseña.
 */
const construirProgresoLocal = async (
  inscripcion: Inscripcion,
): Promise<InscripcionProgreso> => {
  const contenido = await courseContentService.getContenidoCurso(
    inscripcion.cursoId,
  );
  const resena = await resenaService.getByUsuarioYCurso(
    inscripcion.usuarioId,
    inscripcion.cursoId,
  );
  const completadas = new Set(leerProgresoLocal()[inscripcion.id] ?? []);
  const lecciones: LeccionProgreso[] = [];
  let totalLecciones = 0;
  let leccionesCompletadas = 0;
  let suma = 0;

  contenido.secciones.forEach((seccion) => {
    const porcentajeSeccion = Number(seccion.porcentaje ?? 0);

    seccion.lecciones.forEach((leccion) => {
      const porcentajeLeccion = Number(leccion.porcentaje ?? 0);
      const completado = completadas.has(leccion.id);
      const porcentajeCurso = redondearPorcentaje(
        (porcentajeSeccion * porcentajeLeccion) / 100,
      );

      totalLecciones += 1;
      if (completado) {
        leccionesCompletadas += 1;
        suma += porcentajeCurso;
      }

      lecciones.push({
        leccionId: leccion.id,
        seccionId: seccion.id,
        completado,
        fechaCompletado: null,
        porcentajeSeccion,
        porcentajeLeccion,
        porcentajeCurso,
      });
    });
  });

  const todasCompletadas =
    totalLecciones > 0 && leccionesCompletadas === totalLecciones;
  // La reseña es requisito para finalizar: sin ella no se supera el 99%.
  const puedeFinalizar = todasCompletadas && !!resena;
  const progreso = puedeFinalizar ? 100 : Math.min(99, Math.round(suma));
  const actualizada = aplicarProgreso(inscripcion, progreso);
  upsertLocal(actualizada);

  return { inscripcion: actualizada, lecciones };
};

/**
 * Servicio de inscripciones.
 *
 * - Con `REACT_APP_API_URL` definido, los datos se cargan desde D1 en el
 *   arranque (`refreshFromApi`) y las escrituras se envían al backend.
 * - Sin API, se conserva el respaldo en localStorage con datos demo.
 */
export const inscripcionService = {
  getAll: (): Inscripcion[] => leer(),

  getByUsuario: (usuarioId: string, incluirCanceladas = false): Inscripcion[] => {
    const inscripciones = leer().filter((inscripcion) => inscripcion.usuarioId === usuarioId);
    return incluirCanceladas
      ? inscripciones
      : inscripciones.filter((inscripcion) => inscripcion.estado !== 'cancelada');
  },

  getByCurso: (cursoId: string): Inscripcion[] =>
    leer().filter(
      (inscripcion) => inscripcion.cursoId === cursoId && inscripcion.estado !== 'cancelada',
    ),

  getByUsuarioYCurso: (usuarioId: string, cursoId: string): Inscripcion | undefined =>
    leer().find(
      (inscripcion) => inscripcion.usuarioId === usuarioId && inscripcion.cursoId === cursoId,
    ),

  estaInscrito: (usuarioId: string, cursoId: string): boolean => {
    const inscripcion = inscripcionService.getByUsuarioYCurso(usuarioId, cursoId);
    return !!inscripcion && inscripcion.estado !== 'cancelada';
  },

  /** Reemplaza la caché local con las inscripciones del backend. */
  refreshFromApi: async (): Promise<Inscripcion[]> => {
    if (!isApiEnabled()) return leer();

    const collected: Inscripcion[] = [];
    const pageSize = 100;
    let offset = 0;

    // El backend limita a 100 filas por página; se pagina hasta agotar.
    for (let guard = 0; guard < 100; guard += 1) {
      const data = await apiRequest<unknown[]>(
        `/inscripciones${buildQuery({ limit: pageSize, offset })}`,
      );
      const page = Array.isArray(data) ? data.map(normalizeInscripcion) : [];
      collected.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }

    guardar(collected);
    return collected;
  },

  inscribir: async (usuarioId: string, cursoId: string): Promise<Inscripcion> => {
    if (isApiEnabled()) {
      const created = await apiRequest<unknown>(`/usuarios/${usuarioId}/inscripciones`, {
        method: 'POST',
        body: { cursoId },
      });
      const normalized = normalizeInscripcion(created);
      upsertLocal(normalized);
      return normalized;
    }

    const inscripciones = leer();
    const existente = inscripciones.find(
      (inscripcion) => inscripcion.usuarioId === usuarioId && inscripcion.cursoId === cursoId,
    );

    if (existente) {
      if (existente.estado !== 'cancelada') return existente;

      const reactivada: Inscripcion = {
        ...existente,
        estado: 'activa',
        progreso: 0,
        fechaInscripcion: now(),
        fechaCompletado: undefined,
        fechaActualizacion: now(),
      };

      guardar(
        inscripciones.map((inscripcion) =>
          inscripcion.id === existente.id ? reactivada : inscripcion,
        ),
      );
      return reactivada;
    }

    const nueva: Inscripcion = {
      id: generarId(),
      usuarioId,
      cursoId,
      estado: 'activa',
      progreso: 0,
      fechaInscripcion: now(),
      fechaActualizacion: now(),
    };

    guardar([...inscripciones, nueva]);
    return nueva;
  },

  /** Cancela la inscripción de un estudiante en un curso. */
  salirDelCurso: async (usuarioId: string, cursoId: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(
        `/usuarios/${usuarioId}/inscripciones/${cursoId}`,
        { method: 'DELETE' },
      );

      const inscripciones = leer();
      guardar(
        inscripciones.map((inscripcion) =>
          inscripcion.usuarioId === usuarioId && inscripcion.cursoId === cursoId
            ? {
                ...inscripcion,
                estado: 'cancelada' as EstadoInscripcion,
                fechaActualizacion: now(),
              }
            : inscripcion,
        ),
      );
      return true;
    }

    const inscripciones = leer();
    let encontrada = false;
    const actualizadas = inscripciones.map((inscripcion) => {
      if (inscripcion.usuarioId !== usuarioId || inscripcion.cursoId !== cursoId) {
        return inscripcion;
      }
      encontrada = true;
      return {
        ...inscripcion,
        estado: 'cancelada' as EstadoInscripcion,
        fechaActualizacion: now(),
      };
    });

    if (!encontrada) return false;
    guardar(actualizadas);
    return true;
  },

  /**
   * Devuelve el progreso ponderado de una inscripción, incluyendo el estado
   * de cada lección y su peso dentro de la sección y del curso.
   */
  getProgresoDetalle: async (
    inscripcionId: string,
  ): Promise<InscripcionProgreso | null> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(
        `/inscripciones/${inscripcionId}/progreso`,
      );
      const detalle = normalizarProgresoDetalle(data);
      upsertLocal(detalle.inscripcion);
      return detalle;
    }

    const inscripcion = leer().find((item) => item.id === inscripcionId);
    return inscripcion ? construirProgresoLocal(inscripcion) : null;
  },

  /**
   * Marca o desmarca una lección. El backend recalcula el progreso ponderado
   * de la inscripción y la marca como completada solo al llegar a 100%.
   */
  marcarLeccion: async (
    inscripcionId: string,
    leccionId: string,
    completado: boolean,
  ): Promise<InscripcionProgreso | null> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(
        `/inscripciones/${inscripcionId}/lecciones/${leccionId}`,
        { method: 'PUT', body: { completado } },
      );
      const respuesta = normalizarProgresoDetalle(data);
      upsertLocal(respuesta.inscripcion);

      // La respuesta del PUT solo incluye la lección modificada; se consulta
      // el detalle completo para reflejar todas las lecciones.
      try {
        const detalle = await inscripcionService.getProgresoDetalle(
          inscripcionId,
        );
        return detalle ?? respuesta;
      } catch {
        return respuesta;
      }
    }

    const inscripcion = leer().find((item) => item.id === inscripcionId);
    if (!inscripcion) return null;

    const contenido = await courseContentService.getContenidoCurso(
      inscripcion.cursoId,
    );
    const existe = contenido.secciones.some((seccion) =>
      seccion.lecciones.some((leccion) => leccion.id === leccionId),
    );
    if (!existe) {
      throw new Error('La lección no pertenece a este curso.');
    }

    const store = leerProgresoLocal();
    const completadas = new Set(store[inscripcionId] ?? []);
    if (completado) {
      completadas.add(leccionId);
    } else {
      completadas.delete(leccionId);
    }
    store[inscripcionId] = Array.from(completadas);
    guardarProgresoLocal(store);

    return construirProgresoLocal(inscripcion);
  },

  actualizarProgreso: async (id: string, progreso: number): Promise<Inscripcion | null> => {
    if (isApiEnabled()) {
      const updated = await apiRequest<unknown>(`/inscripciones/${id}`, {
        method: 'PATCH',
        body: { progreso },
      });
      const normalized = normalizeInscripcion(updated);
      upsertLocal(normalized);
      return normalized;
    }

    const inscripciones = leer();
    const indice = inscripciones.findIndex((inscripcion) => inscripcion.id === id);
    if (indice === -1) return null;

    const actualizada = aplicarProgreso(inscripciones[indice], progreso);
    inscripciones[indice] = actualizada;
    guardar(inscripciones);
    return actualizada;
  },

  actualizarProgresoPorCurso: async (
    usuarioId: string,
    cursoId: string,
    progreso: number,
  ): Promise<Inscripcion | null> => {
    const inscripcion = inscripcionService.getByUsuarioYCurso(usuarioId, cursoId);
    return inscripcion
      ? inscripcionService.actualizarProgreso(inscripcion.id, progreso)
      : null;
  },

  completar: async (id: string): Promise<Inscripcion | null> => {
    if (isApiEnabled()) {
      const updated = await apiRequest<unknown>(`/inscripciones/${id}`, {
        method: 'PATCH',
        body: { estado: 'completada', progreso: 100 },
      });
      const normalized = normalizeInscripcion(updated);
      upsertLocal(normalized);
      return normalized;
    }

    const inscripciones = leer();
    const indice = inscripciones.findIndex((inscripcion) => inscripcion.id === id);
    if (indice === -1) return null;

    const completada: Inscripcion = {
      ...inscripciones[indice],
      estado: 'completada',
      progreso: 100,
      fechaCompletado: now(),
      fechaActualizacion: now(),
    };

    inscripciones[indice] = completada;
    guardar(inscripciones);
    return completada;
  },

  cancelar: async (id: string): Promise<Inscripcion | null> => {
    if (isApiEnabled()) {
      const updated = await apiRequest<unknown>(`/inscripciones/${id}`, {
        method: 'PATCH',
        body: { estado: 'cancelada' },
      });
      const normalized = normalizeInscripcion(updated);
      upsertLocal(normalized);
      return normalized;
    }

    const inscripciones = leer();
    const indice = inscripciones.findIndex((inscripcion) => inscripcion.id === id);
    if (indice === -1) return null;

    const cancelada: Inscripcion = {
      ...inscripciones[indice],
      estado: 'cancelada',
      fechaActualizacion: now(),
    };

    inscripciones[indice] = cancelada;
    guardar(inscripciones);
    return cancelada;
  },

  eliminar: async (id: string): Promise<boolean> => {
    const inscripciones = leer();
    const inscripcion = inscripciones.find((item) => item.id === id);
    if (!inscripcion) return false;

    if (isApiEnabled()) {
      // El backend cancela la inscripción en lugar de borrarla físicamente.
      await apiRequest<unknown>(
        `/usuarios/${inscripcion.usuarioId}/inscripciones/${inscripcion.cursoId}`,
        { method: 'DELETE' },
      );
    }

    guardar(inscripciones.filter((item) => item.id !== id));
    return true;
  },

  getResumenPorUsuario: (
    usuarioId: string,
  ): { total: number; completadas: number; promedio: number } => {
    const inscripciones = inscripcionService.getByUsuario(usuarioId);
    const completadas = inscripciones.filter(
      (inscripcion) => inscripcion.estado === 'completada',
    ).length;
    const promedio =
      inscripciones.length > 0
        ? Math.round(
            inscripciones.reduce((suma, inscripcion) => suma + inscripcion.progreso, 0) /
              inscripciones.length,
          )
        : 0;

    return { total: inscripciones.length, completadas, promedio };
  },

  resetToMockData: (): void => {
    guardar(mockInscripciones);
  },
};
