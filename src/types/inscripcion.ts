export type EstadoInscripcion = 'activa' | 'completada' | 'cancelada';

/**
 * Representa una fila de la tabla `inscripciones`.
 * Los IDs se manejan como string en el frontend y se corresponden
 * con los IDs numéricos de SQLite.
 */
export interface Inscripcion {
  id: string;
  usuarioId: string;
  cursoId: string;
  estado: EstadoInscripcion;
  progreso: number;
  fechaInscripcion: string;
  fechaCompletado?: string;
  ultimoAcceso?: string;
  fechaActualizacion: string;
}

/**
 * Progreso de una lección dentro de una inscripción.
 * El peso real de la lección en el curso es
 * `porcentajeSeccion × porcentajeLeccion / 100`.
 */
export interface LeccionProgreso {
  leccionId: string;
  seccionId: string;
  completado: boolean;
  fechaCompletado?: string | null;
  /** Peso de la sección sobre el total del curso (0–100). */
  porcentajeSeccion: number;
  /** Peso de la lección dentro de su sección (0–100). */
  porcentajeLeccion: number;
  /** Peso real de la lección sobre el total del curso. */
  porcentajeCurso: number;
}

export interface InscripcionProgreso {
  inscripcion: Inscripcion;
  lecciones: LeccionProgreso[];
}
