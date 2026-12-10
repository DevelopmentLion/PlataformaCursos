import {
  ContenidoLeccion,
  CursoContenido,
  CursoLeccion,
  CursoSeccion,
  CursoSeccionConLecciones,
  NuevaLeccionInput,
  NuevaSeccionInput,
  NuevoContenidoInput,
  ObjetivoCurso,
  PonderacionSeccionInput,
  SeccionInicialInput,
} from '../types/cursoContenido';
import { ContentType } from '../types/content';
import { apiRequest, isApiEnabled, readField, toId } from './apiClient';
import { courseService } from './courseService';

const STORAGE_KEY = 'course_content';

type Store = Record<string, CursoContenido>;

const now = (): string => new Date().toISOString();

const generarId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const rawRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

const rawArray = (...values: unknown[]): unknown[] => {
  for (const value of values) {
    if (Array.isArray(value)) return value;
  }
  return [];
};

const esVerdadero = (value: unknown): boolean =>
  value === true || value === 1 || value === '1' || value === 'true';

const normalizarDescargable = (value: unknown): boolean =>
  value === undefined || value === null ? true : esVerdadero(value);

const normalizarObjetivo = (
  raw: unknown,
  cursoId: string,
  index: number,
): ObjetivoCurso => {
  if (typeof raw === 'string') {
    return {
      id: `obj-${cursoId}-${index}`,
      cursoId,
      descripcion: raw,
      orden: index,
    };
  }

  const item = rawRecord(raw);
  return {
    id: toId(readField(item, 'id')) || `obj-${cursoId}-${index}`,
    cursoId: toId(readField(item, 'cursoId', 'curso_id')) || cursoId,
    descripcion:
      readField<string>(item, 'descripcion') ||
      readField<string>(item, 'description') ||
      '',
    orden: Number(readField<number>(item, 'orden', 'order') ?? index),
  };
};

const normalizarContenidoItem = (
  raw: unknown,
  leccionId: string,
  index: number,
): ContenidoLeccion => {
  const item = rawRecord(raw);
  return {
    id: toId(readField(item, 'id')) || `cont-${leccionId}-${index}`,
    leccionId:
      toId(readField(item, 'leccionId', 'leccion_id')) || leccionId,
    tipo:
      (readField<ContentType>(item, 'tipo', 'type') as ContentType) || 'file',
    titulo:
      readField<string>(item, 'titulo') ||
      readField<string>(item, 'title') ||
      '',
    url: readField<string>(item, 'url'),
    contenido:
      readField<string>(item, 'contenido') ||
      readField<string>(item, 'content'),
    duracion:
      readField<string>(item, 'duracion') ||
      readField<string>(item, 'duration'),
    tamanoArchivo:
      readField<string>(item, 'tamanoArchivo', 'tamano_archivo') ||
      readField<string>(item, 'fileSize'),
    descargable: normalizarDescargable(
      readField<unknown>(item, 'descargable', 'allow_download') ??
        readField<unknown>(item, 'allowDownload'),
    ),
    orden: Number(readField<number>(item, 'orden', 'order') ?? index),
  };
};

const normalizarLeccion = (
  raw: unknown,
  seccionId: string,
  index: number,
): CursoLeccion => {
  const item = rawRecord(raw);
  const id = toId(readField(item, 'id')) || `lec-${seccionId}-${index}`;
  const contenidoRaw = rawArray(
    readField(item, 'contenido'),
    readField(item, 'content'),
    readField(item, 'contenidos'),
  );

  return {
    id,
    seccionId:
      toId(readField(item, 'seccionId', 'seccion_id')) || seccionId,
    titulo:
      readField<string>(item, 'titulo') ||
      readField<string>(item, 'title') ||
      '',
    descripcion:
      readField<string>(item, 'descripcion') ||
      readField<string>(item, 'description'),
    orden: Number(readField<number>(item, 'orden', 'order') ?? index),
    esPreview: Boolean(
      readField<boolean>(item, 'esPreview', 'es_preview') ??
        readField<boolean>(item, 'isPreview') ??
        false,
    ),
    porcentaje: Number(
      readField<number>(item, 'porcentaje', 'percentage') ?? 0,
    ),
    contenido: contenidoRaw.map((content, contentIndex) =>
      normalizarContenidoItem(content, id, contentIndex),
    ),
  };
};

const normalizarSeccion = (
  raw: unknown,
  cursoId: string,
  index: number,
): CursoSeccionConLecciones => {
  const item = rawRecord(raw);
  const id = toId(readField(item, 'id')) || `sec-${cursoId}-${index}`;
  const leccionesRaw = rawArray(
    readField(item, 'lecciones'),
    readField(item, 'lessons'),
  );

  return {
    id,
    cursoId: toId(readField(item, 'cursoId', 'curso_id')) || cursoId,
    titulo:
      readField<string>(item, 'titulo') ||
      readField<string>(item, 'title') ||
      '',
    descripcion:
      readField<string>(item, 'descripcion') ||
      readField<string>(item, 'description'),
    duracion:
      readField<string>(item, 'duracion') ||
      readField<string>(item, 'duration'),
    orden: Number(readField<number>(item, 'orden', 'order') ?? index),
    porcentaje: Number(
      readField<number>(item, 'porcentaje', 'percentage') ?? 0,
    ),
    lecciones: leccionesRaw.map((leccion, lessonIndex) =>
      normalizarLeccion(leccion, id, lessonIndex),
    ),
  };
};

const normalizarContenidoCurso = (raw: unknown, cursoId: string): CursoContenido => {
  const item = rawRecord(raw);
  const objetivosRaw = rawArray(readField(item, 'objetivos'), readField(item, 'objectives'));
  const seccionesRaw = rawArray(readField(item, 'secciones'), readField(item, 'sections'));

  return {
    cursoId: toId(readField(item, 'cursoId', 'curso_id')) || cursoId,
    objetivos: objetivosRaw.map((objetivo, index) =>
      normalizarObjetivo(objetivo, cursoId, index),
    ),
    secciones: seccionesRaw.map((seccion, index) =>
      normalizarSeccion(seccion, cursoId, index),
    ),
  };
};

const leerStore = (): Store => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return {};

  try {
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object' ? (parsed as Store) : {};
  } catch {
    return {};
  }
};

const guardarStore = (store: Store): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
};

const contenidoDesdeCurso = (cursoId: string): CursoContenido | null => {
  const course = courseService.getCourseById(cursoId);
  if (!course) return null;

  return {
    cursoId,
    objetivos: (course.learningObjectives || []).map((descripcion, index) => ({
      id: `obj-${cursoId}-${index}`,
      cursoId,
      descripcion,
      orden: index,
    })),
    secciones: (course.sections || []).map((section, index) => ({
      id: section.id,
      cursoId,
      titulo: section.title,
      duracion: section.duration,
      orden: index,
      porcentaje: section.porcentaje ?? 0,
      lecciones: [],
    })),
  };
};

const asegurarContenidoLocal = (cursoId: string): CursoContenido => {
  const store = leerStore();
  if (store[cursoId]) return store[cursoId];

  const seed = contenidoDesdeCurso(cursoId) || {
    cursoId,
    objetivos: [],
    secciones: [],
  };

  store[cursoId] = seed;
  guardarStore(store);
  return seed;
};

const buscarSeccion = (
  store: Store,
  seccionId: string,
): { contenido: CursoContenido; seccion: CursoSeccionConLecciones } | null => {
  const cursoIds = Object.keys(store);
  for (const cursoId of cursoIds) {
    const seccion = store[cursoId].secciones.find((item) => item.id === seccionId);
    if (seccion) return { contenido: store[cursoId], seccion };
  }
  return null;
};

const buscarLeccion = (
  store: Store,
  leccionId: string,
): { contenido: CursoContenido; leccion: CursoLeccion } | null => {
  const cursoIds = Object.keys(store);
  for (const cursoId of cursoIds) {
    for (const seccion of store[cursoId].secciones) {
      const leccion = seccion.lecciones.find((item) => item.id === leccionId);
      if (leccion) return { contenido: store[cursoId], leccion };
    }
  }
  return null;
};

/**
 * Servicio de contenido del curso.
 *
 * Backend esperado:
 *   GET    /cursos/:cursoId/contenido
 *   POST   /cursos/:cursoId/contenido
 *   POST   /cursos/:cursoId/secciones
 *   DELETE /secciones/:seccionId
 *   POST   /secciones/:seccionId/lecciones
 *   DELETE /lecciones/:leccionId
 *   POST   /lecciones/:leccionId/contenidos
 *   PUT    /lecciones/:leccionId/contenidos/orden
 *   PATCH  /contenidos/:contenidoId
 *   DELETE /contenidos/:contenidoId
 *
 * Los cuerpos se envían en snake_case, igual que las tablas SQLite.
 * Las respuestas se aceptan en camelCase o snake_case.
 */
export const courseContentService = {
  getContenidoCurso: async (cursoId: string): Promise<CursoContenido> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(`/cursos/${cursoId}/contenido`);
      return normalizarContenidoCurso(data, cursoId);
    }

    return asegurarContenidoLocal(cursoId);
  },

  crearContenidoInicial: async (
    cursoId: string,
    objetivos: string[],
    secciones: SeccionInicialInput[],
  ): Promise<CursoContenido> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(`/cursos/${cursoId}/contenido`, {
        method: 'POST',
        body: {
          objetivos: objetivos.map((descripcion, orden) => ({ descripcion, orden })),
          secciones: secciones.map((seccion, orden) => ({
            titulo: seccion.titulo,
            descripcion: seccion.descripcion,
            duracion: seccion.duracion,
            orden: seccion.orden ?? orden,
            porcentaje: seccion.porcentaje ?? 0,
          })),
        },
      });
      return normalizarContenidoCurso(data, cursoId);
    }

    const contenido: CursoContenido = {
      cursoId,
      objetivos: objetivos.map((descripcion, orden) => ({
        id: generarId('obj'),
        cursoId,
        descripcion,
        orden,
      })),
      secciones: secciones.map((seccion, orden) => ({
        id: generarId('sec'),
        cursoId,
        titulo: seccion.titulo,
        descripcion: seccion.descripcion,
        duracion: seccion.duracion,
        orden: seccion.orden ?? orden,
        porcentaje: seccion.porcentaje ?? 0,
        lecciones: [],
      })),
    };

    const store = leerStore();
    store[cursoId] = contenido;
    guardarStore(store);
    return contenido;
  },

  /**
   * Reemplaza objetivos y sincroniza las secciones de un curso.
   * Las secciones con `id` existente se actualizan conservando sus lecciones;
   * las que no lo tienen se crean y las ausentes se eliminan.
   */
  actualizarContenido: async (
    cursoId: string,
    objetivos: string[],
    secciones: SeccionInicialInput[],
  ): Promise<CursoContenido> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(`/cursos/${cursoId}/contenido`, {
        method: 'PUT',
        body: {
          objetivos: objetivos.map((descripcion, orden) => ({ descripcion, orden })),
          secciones: secciones.map((seccion, orden) => ({
            id: seccion.id,
            titulo: seccion.titulo,
            descripcion: seccion.descripcion,
            duracion: seccion.duracion,
            orden: seccion.orden ?? orden,
            porcentaje: seccion.porcentaje ?? 0,
          })),
        },
      });
      return normalizarContenidoCurso(data, cursoId);
    }

    const anterior = asegurarContenidoLocal(cursoId);
    const contenido: CursoContenido = {
      cursoId,
      objetivos: objetivos.map((descripcion, orden) => ({
        id: generarId('obj'),
        cursoId,
        descripcion,
        orden,
      })),
      secciones: secciones.map((seccion, orden) => {
        const previa = seccion.id
          ? anterior.secciones.find((item) => item.id === seccion.id)
          : undefined;

        return {
          id: previa?.id ?? generarId('sec'),
          cursoId,
          titulo: seccion.titulo,
          descripcion: seccion.descripcion,
          duracion: seccion.duracion,
          orden: seccion.orden ?? orden,
          porcentaje: seccion.porcentaje ?? previa?.porcentaje ?? 0,
          lecciones: previa?.lecciones ?? [],
        };
      }),
    };

    const store = leerStore();
    store[cursoId] = contenido;
    guardarStore(store);
    return contenido;
  },

  crearSeccion: async (
    cursoId: string,
    data: NuevaSeccionInput,
  ): Promise<CursoSeccion> => {
    if (isApiEnabled()) {
      const response = await apiRequest<unknown>(`/cursos/${cursoId}/secciones`, {
        method: 'POST',
        body: {
          titulo: data.titulo,
          descripcion: data.descripcion,
          duracion: data.duracion,
          orden: data.orden ?? 0,
          porcentaje: data.porcentaje ?? 0,
        },
      });
      return normalizarSeccion(response, cursoId, data.orden ?? 0);
    }

    const contenido = asegurarContenidoLocal(cursoId);
    const store = leerStore();
    const nueva: CursoSeccionConLecciones = {
      id: generarId('sec'),
      cursoId,
      titulo: data.titulo,
      descripcion: data.descripcion,
      duracion: data.duracion,
      orden: data.orden ?? contenido.secciones.length,
      porcentaje: data.porcentaje ?? 0,
      lecciones: [],
    };
    contenido.secciones.push(nueva);
    store[cursoId] = contenido;
    guardarStore(store);
    return nueva;
  },

  eliminarSeccion: async (seccionId: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/secciones/${seccionId}`, { method: 'DELETE' });
      return true;
    }

    const store = leerStore();
    const encontrada = buscarSeccion(store, seccionId);
    if (!encontrada) return false;

    encontrada.contenido.secciones = encontrada.contenido.secciones.filter(
      (seccion) => seccion.id !== seccionId,
    );
    guardarStore(store);
    return true;
  },

  crearLeccion: async (
    seccionId: string,
    data: NuevaLeccionInput,
  ): Promise<CursoLeccion> => {
    if (isApiEnabled()) {
      const response = await apiRequest<unknown>(
        `/secciones/${seccionId}/lecciones`,
        {
          method: 'POST',
          body: {
            titulo: data.titulo,
            descripcion: data.descripcion,
            orden: data.orden ?? 0,
            es_preview: data.esPreview ? 1 : 0,
            porcentaje: data.porcentaje ?? 0,
          },
        },
      );
      return normalizarLeccion(response, seccionId, data.orden ?? 0);
    }

    const store = leerStore();
    const encontrada = buscarSeccion(store, seccionId);
    if (!encontrada) {
      throw new Error('La sección no existe');
    }

    const nueva: CursoLeccion = {
      id: generarId('lec'),
      seccionId,
      titulo: data.titulo,
      descripcion: data.descripcion,
      orden: data.orden ?? encontrada.seccion.lecciones.length,
      esPreview: !!data.esPreview,
      porcentaje: data.porcentaje ?? 0,
      contenido: [],
    };

    encontrada.seccion.lecciones.push(nueva);
    guardarStore(store);
    return nueva;
  },

  eliminarLeccion: async (leccionId: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/lecciones/${leccionId}`, { method: 'DELETE' });
      return true;
    }

    const store = leerStore();
    const cursoIds = Object.keys(store);
    for (const cursoId of cursoIds) {
      for (const seccion of store[cursoId].secciones) {
        const antes = seccion.lecciones.length;
        seccion.lecciones = seccion.lecciones.filter(
          (leccion) => leccion.id !== leccionId,
        );
        if (seccion.lecciones.length !== antes) {
          guardarStore(store);
          return true;
        }
      }
    }
    return false;
  },

  /**
   * Guarda la ponderación completa del curso: porcentaje de cada sección
   * sobre el curso y porcentaje de cada lección dentro de su sección.
   */
  guardarPonderacion: async (
    cursoId: string,
    secciones: PonderacionSeccionInput[],
  ): Promise<CursoContenido> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(`/cursos/${cursoId}/ponderacion`, {
        method: 'PUT',
        body: { secciones },
      });
      return normalizarContenidoCurso(data, cursoId);
    }

    const store = leerStore();
    const contenido = store[cursoId] ?? asegurarContenidoLocal(cursoId);
    const porcentajeSeccion = new Map(
      secciones.map((seccion) => [seccion.id, seccion.porcentaje]),
    );
    const porcentajeLeccion = new Map<string, number>();
    secciones.forEach((seccion) => {
      seccion.lecciones.forEach((leccion) => {
        porcentajeLeccion.set(leccion.id, leccion.porcentaje);
      });
    });

    const actualizado: CursoContenido = {
      ...contenido,
      secciones: contenido.secciones.map((seccion) => ({
        ...seccion,
        porcentaje:
          porcentajeSeccion.get(seccion.id) ?? seccion.porcentaje ?? 0,
        lecciones: seccion.lecciones.map((leccion) => ({
          ...leccion,
          porcentaje:
            porcentajeLeccion.get(leccion.id) ?? leccion.porcentaje ?? 0,
        })),
      })),
    };

    store[cursoId] = actualizado;
    guardarStore(store);
    return actualizado;
  },

  crearContenido: async (
    leccionId: string,
    data: NuevoContenidoInput,
  ): Promise<ContenidoLeccion> => {
    if (isApiEnabled()) {
      const response = await apiRequest<unknown>(
        `/lecciones/${leccionId}/contenidos`,
        {
          method: 'POST',
          body: {
            tipo: data.tipo,
            titulo: data.titulo,
            url: data.url,
            contenido: data.contenido,
            duracion: data.duracion,
            tamano_archivo: data.tamanoArchivo,
            descargable: data.descargable ?? true,
            orden: data.orden ?? 0,
          },
        },
      );
      return normalizarContenidoItem(response, leccionId, data.orden ?? 0);
    }

    const store = leerStore();
    const encontrada = buscarLeccion(store, leccionId);
    if (!encontrada) {
      throw new Error('La lección no existe');
    }

    const nuevo: ContenidoLeccion = {
      id: generarId('cont'),
      leccionId,
      tipo: data.tipo,
      titulo: data.titulo,
      url: data.url,
      contenido: data.contenido,
      duracion: data.duracion,
      tamanoArchivo: data.tamanoArchivo,
      descargable: data.descargable ?? true,
      orden: data.orden ?? encontrada.leccion.contenido.length,
    };

    encontrada.leccion.contenido.push(nuevo);
    guardarStore(store);
    return nuevo;
  },

  editarContenido: async (
    contenidoId: string,
    data: Partial<NuevoContenidoInput>,
  ): Promise<ContenidoLeccion | null> => {
    if (isApiEnabled()) {
      const response = await apiRequest<unknown>(`/contenidos/${contenidoId}`, {
        method: 'PATCH',
        body: {
          titulo: data.titulo,
          url: data.url,
          contenido: data.contenido,
          duracion: data.duracion,
          tamano_archivo: data.tamanoArchivo,
          descargable: data.descargable,
          orden: data.orden,
        },
      });
      return normalizarContenidoItem(response, '', data.orden ?? 0);
    }

    const store = leerStore();
    for (const cursoId of Object.keys(store)) {
      for (const seccion of store[cursoId].secciones) {
        for (const leccion of seccion.lecciones) {
          const indice = leccion.contenido.findIndex(
            (item) => item.id === contenidoId,
          );
          if (indice < 0) continue;

          leccion.contenido[indice] = {
            ...leccion.contenido[indice],
            ...(data.titulo !== undefined ? { titulo: data.titulo } : {}),
            ...(data.url !== undefined ? { url: data.url } : {}),
            ...(data.contenido !== undefined ? { contenido: data.contenido } : {}),
            ...(data.duracion !== undefined ? { duracion: data.duracion } : {}),
            ...(data.tamanoArchivo !== undefined
              ? { tamanoArchivo: data.tamanoArchivo }
              : {}),
            ...(data.descargable !== undefined
              ? { descargable: data.descargable }
              : {}),
            ...(data.orden !== undefined ? { orden: data.orden } : {}),
          };
          guardarStore(store);
          return leccion.contenido[indice];
        }
      }
    }
    return null;
  },

  /**
   * Guarda el orden de los contenidos de una lección.
   * `contenidoIds` debe incluir todos los contenidos en el orden deseado.
   */
  reordenarContenidos: async (
    leccionId: string,
    contenidoIds: string[],
  ): Promise<void> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/lecciones/${leccionId}/contenidos/orden`, {
        method: 'PUT',
        body: { contenidoIds },
      });
      return;
    }

    const store = leerStore();
    const encontrada = buscarLeccion(store, leccionId);
    if (!encontrada) {
      throw new Error('La lección no existe');
    }

    const posiciones = new Map(
      contenidoIds.map((id, index) => [id, index] as const),
    );
    encontrada.leccion.contenido = [...encontrada.leccion.contenido]
      .sort(
        (a, b) =>
          (posiciones.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
          (posiciones.get(b.id) ?? Number.MAX_SAFE_INTEGER),
      )
      .map((item, index) => ({ ...item, orden: index }));

    guardarStore(store);
  },

  eliminarContenido: async (contenidoId: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/contenidos/${contenidoId}`, { method: 'DELETE' });
      return true;
    }

    const store = leerStore();
    const cursoIds = Object.keys(store);
    for (const cursoId of cursoIds) {
      for (const seccion of store[cursoId].secciones) {
        for (const leccion of seccion.lecciones) {
          const antes = leccion.contenido.length;
          leccion.contenido = leccion.contenido.filter(
            (content) => content.id !== contenidoId,
          );
          if (leccion.contenido.length !== antes) {
            guardarStore(store);
            return true;
          }
        }
      }
    }
    return false;
  },

  /** Útil para pruebas o para reiniciar el contenido local. */
  resetToCourseData: (): void => {
    const store = leerStore();
    const cursos = courseService.getAllCourses();
    cursos.forEach((curso) => {
      const contenido = contenidoDesdeCurso(curso.id);
      if (contenido) store[curso.id] = contenido;
    });
    guardarStore(store);
  },

  /** Expone el timestamp actual con el formato que usa el backend. */
  getTimestamp: now,
};
