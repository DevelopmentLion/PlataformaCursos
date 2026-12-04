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
