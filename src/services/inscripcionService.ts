import { Inscripcion } from '../types/inscripcion';

const INSCRIPCIONES_STORAGE_KEY = 'inscripciones';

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

const leer = (): Inscripcion[] => {
  const stored = localStorage.getItem(INSCRIPCIONES_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(INSCRIPCIONES_STORAGE_KEY, JSON.stringify(mockInscripciones));
    return mockInscripciones.map((inscripcion) => ({ ...inscripcion }));
  }

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? (parsed as Inscripcion[]) : [];
  } catch {
    return [];
  }
};

const guardar = (inscripciones: Inscripcion[]): void => {
  localStorage.setItem(INSCRIPCIONES_STORAGE_KEY, JSON.stringify(inscripciones));
};

const aplicarProgreso = (inscripcion: Inscripcion, progreso: number): Inscripcion => {
  const valor = normalizarProgreso(progreso);
  const completada = valor === 100;

  return {
    ...inscripcion,
    progreso: valor,
    estado: completada ? 'completada' : inscripcion.estado === 'completada' ? 'activa' : inscripcion.estado,
    fechaCompletado: completada ? inscripcion.fechaCompletado || now() : undefined,
    fechaActualizacion: now(),
  };
};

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

  inscribir: (usuarioId: string, cursoId: string): Inscripcion => {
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

  actualizarProgreso: (id: string, progreso: number): Inscripcion | null => {
    const inscripciones = leer();
    const indice = inscripciones.findIndex((inscripcion) => inscripcion.id === id);
    if (indice === -1) return null;

    const actualizada = aplicarProgreso(inscripciones[indice], progreso);
    inscripciones[indice] = actualizada;
    guardar(inscripciones);
    return actualizada;
  },

  actualizarProgresoPorCurso: (
    usuarioId: string,
    cursoId: string,
    progreso: number,
  ): Inscripcion | null => {
    const inscripcion = inscripcionService.getByUsuarioYCurso(usuarioId, cursoId);
    return inscripcion ? inscripcionService.actualizarProgreso(inscripcion.id, progreso) : null;
  },

  completar: (id: string): Inscripcion | null => {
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

  cancelar: (id: string): Inscripcion | null => {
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

  eliminar: (id: string): boolean => {
    const inscripciones = leer();
    const filtradas = inscripciones.filter((inscripcion) => inscripcion.id !== id);
    if (filtradas.length === inscripciones.length) return false;

    guardar(filtradas);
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
