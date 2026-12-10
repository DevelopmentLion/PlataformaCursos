import { ContentType } from './content';

/**
 * Tipos que representan las tablas de contenido del curso:
 * objetivos_curso, secciones, lecciones y contenido_lecciones.
 */

export interface ObjetivoCurso {
  id: string;
  cursoId: string;
  descripcion: string;
  orden: number;
}

export interface CursoSeccion {
  id: string;
  cursoId: string;
  titulo: string;
  descripcion?: string;
  duracion?: string;
  orden: number;
  /** Peso de la sección sobre el total del curso (0–100). */
  porcentaje?: number;
}

export interface CursoLeccion {
  id: string;
  seccionId: string;
  titulo: string;
  descripcion?: string;
  orden: number;
  esPreview: boolean;
  /** Peso de la lección dentro de su sección (0–100). */
  porcentaje?: number;
  contenido: ContenidoLeccion[];
}

export interface ContenidoLeccion {
  id: string;
  leccionId: string;
  tipo: ContentType;
  titulo: string;
  url?: string;
  contenido?: string;
  duracion?: string;
  tamanoArchivo?: string;
  /** Si el alumno puede descargar el archivo. Por defecto, sí. */
  descargable?: boolean;
  orden: number;
}

export interface CursoSeccionConLecciones extends CursoSeccion {
  lecciones: CursoLeccion[];
}

export interface CursoContenido {
  cursoId: string;
  objetivos: ObjetivoCurso[];
  secciones: CursoSeccionConLecciones[];
}

export interface SeccionInicialInput {
  /** Id de una sección existente; al actualizar contenido permite conservarla. */
  id?: string;
  titulo: string;
  descripcion?: string;
  duracion?: string;
  orden?: number;
  /** Peso de la sección sobre el total del curso (0–100). */
  porcentaje?: number;
}

export interface NuevaSeccionInput {
  titulo: string;
  descripcion?: string;
  duracion?: string;
  orden?: number;
  /** Peso de la sección sobre el total del curso (0–100). */
  porcentaje?: number;
}

export interface NuevaLeccionInput {
  titulo: string;
  descripcion?: string;
  orden?: number;
  esPreview?: boolean;
  /** Peso de la lección dentro de su sección (0–100). */
  porcentaje?: number;
}

export interface PonderacionLeccionInput {
  id: string;
  porcentaje: number;
}

export interface PonderacionSeccionInput {
  id: string;
  porcentaje: number;
  lecciones: PonderacionLeccionInput[];
}

export interface NuevoContenidoInput {
  tipo: ContentType;
  titulo: string;
  url?: string;
  contenido?: string;
  duracion?: string;
  tamanoArchivo?: string;
  descargable?: boolean;
  orden?: number;
}
