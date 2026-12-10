/**
 * Reseña de un curso. Forma parte de los requisitos para dar el curso por
 * finalizado, junto con completar todas las lecciones.
 */
export interface Resena {
  id: string;
  usuarioId: string;
  cursoId: string;
  /** Calificación en estrellas, siempre entre 1 y 5. */
  calificacion: number;
  comentario?: string;
  nombreUsuario?: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}
