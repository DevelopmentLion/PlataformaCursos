/**
 * Registro verificable de una constancia emitida por la plataforma.
 *
 * La información se guarda como una fotografía del curso al momento de
 * emitir el documento, para que la consulta pública no dependa de cambios
 * posteriores en el curso o en el perfil del facilitador.
 */
export interface CertificateRecord {
  id: string;
  /** Código público con el que se consulta la constancia. */
  folio: string;
  /** Inscripción que dio origen a la constancia (si existe). */
  inscripcionId?: string;
  /** Usuario que completó el curso (si existe). */
  usuarioId?: string;
  /** Nombre impreso en la constancia. */
  nombreCompleto: string;
  /** Nombre del curso. */
  cursoTitulo: string;
  cursoId: string;
  /** Duración total del curso, ej. "42h total". */
  duracion: string;
  /** Modalidad del curso, ej. "En línea". */
  modalidad: string;
  /** Facilitador o instructor responsable. */
  facilitador: string;
  /** Temas / módulos que conforman el contenido temático. */
  contenidoTematico: string[];
  fechaEmision: string;
  /** URL del PDF generado, si se almacena en el futuro. */
  url?: string;
}

/** Datos necesarios para emitir una nueva constancia. */
export interface IssueCertificateInput {
  folio?: string;
  inscripcionId?: string;
  usuarioId?: string;
  nombreCompleto: string;
  cursoTitulo: string;
  cursoId: string;
  duracion?: string;
  modalidad?: string;
  facilitador?: string;
  contenidoTematico?: string[];
  url?: string;
}
