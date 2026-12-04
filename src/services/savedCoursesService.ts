import { CursoGuardado } from '../types/cursoGuardado';
import { apiRequest, isApiEnabled, readField, toId } from './apiClient';

const STORAGE_KEY = 'cursos_guardados';

const now = (): string => new Date().toISOString();

const generarId = (): string =>
  `guardado-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const leer = (): CursoGuardado[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? normalizarLista(parsed) : [];
  } catch {
    return [];
  }
};

const guardar = (guardados: CursoGuardado[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(guardados));
};

const normalizar = (raw: Record<string, unknown>): CursoGuardado => ({
  id: toId(readField(raw, 'id')),
  usuarioId: toId(readField(raw, 'usuarioId', 'usuario_id')),
  cursoId: toId(readField(raw, 'cursoId', 'curso_id')),
  fechaGuardado:
    readField<string>(raw, 'fechaGuardado', 'fecha_guardado') || now(),
});

const normalizarLista = (raw: unknown[]): CursoGuardado[] =>
  raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map(normalizar)
    .filter((guardado) => guardado.usuarioId && guardado.cursoId);

const porUsuario = (usuarioId: string): CursoGuardado[] =>
  leer().filter((guardado) => guardado.usuarioId === usuarioId);

/**
 * Servicio de cursos guardados.
 *
 * Backend esperado:
 *   GET    /usuarios/:usuarioId/cursos-guardados
 *   POST   /usuarios/:usuarioId/cursos-guardados   { curso_id }
 *   DELETE /usuarios/:usuarioId/cursos-guardados/:cursoId
 *
 * Mientras no exista REACT_APP_API_URL, se usa localStorage.
 */
export const savedCoursesService = {
  getByUsuario: async (usuarioId: string): Promise<CursoGuardado[]> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>(`/usuarios/${usuarioId}/cursos-guardados`);
      return normalizarLista(Array.isArray(data) ? data : []);
    }

    return porUsuario(usuarioId);
  },

  getCursoIds: async (usuarioId: string): Promise<string[]> => {
    const guardados = await savedCoursesService.getByUsuario(usuarioId);
    return guardados.map((guardado) => guardado.cursoId);
  },

  isSaved: async (usuarioId: string, cursoId: string): Promise<boolean> => {
    const ids = await savedCoursesService.getCursoIds(usuarioId);
    return ids.includes(cursoId);
  },

  add: async (usuarioId: string, cursoId: string): Promise<CursoGuardado> => {
    if (isApiEnabled()) {
      const data = await apiRequest<Record<string, unknown>>(
        `/usuarios/${usuarioId}/cursos-guardados`,
        { method: 'POST', body: { curso_id: cursoId } },
      );
      return normalizar(data || {});
    }

    const guardados = leer();
    const existente = guardados.find(
      (guardado) => guardado.usuarioId === usuarioId && guardado.cursoId === cursoId,
    );
    if (existente) return existente;

    const nuevo: CursoGuardado = {
      id: generarId(),
      usuarioId,
      cursoId,
      fechaGuardado: now(),
    };
    guardar([...guardados, nuevo]);
    return nuevo;
  },

  remove: async (usuarioId: string, cursoId: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(
        `/usuarios/${usuarioId}/cursos-guardados/${cursoId}`,
        { method: 'DELETE' },
      );
      return true;
    }

    const guardados = leer();
    const filtrados = guardados.filter(
      (guardado) => !(guardado.usuarioId === usuarioId && guardado.cursoId === cursoId),
    );
    if (filtrados.length === guardados.length) return false;

    guardar(filtrados);
    return true;
  },

  toggle: async (usuarioId: string, cursoId: string): Promise<string[]> => {
    const ids = await savedCoursesService.getCursoIds(usuarioId);
    if (ids.includes(cursoId)) {
      await savedCoursesService.remove(usuarioId, cursoId);
    } else {
      await savedCoursesService.add(usuarioId, cursoId);
    }
    return savedCoursesService.getCursoIds(usuarioId);
  },
};
