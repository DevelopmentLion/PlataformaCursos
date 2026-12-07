import { Resource, ResourceType } from '../types/resource';
import { apiRequest, buildQuery, isApiEnabled, readField, toId } from './apiClient';

const RESOURCES_STORAGE_KEY = 'resources';

const mockResources: Resource[] = [
  {
    id: 'res1',
    type: 'video',
    title: 'Introducción a React',
    fileName: 'intro-react.mp4',
    url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    fileSize: '15.2 MB',
    uploadedBy: '1',
    uploadedAt: new Date().toISOString(),
    courseId: '1',
  },
  {
    id: 'res2',
    type: 'pdf',
    title: 'Guía de React Hooks',
    fileName: 'react-hooks-guide.pdf',
    url: '#',
    fileSize: '2.5 MB',
    uploadedBy: '1',
    uploadedAt: new Date().toISOString(),
    courseId: '1',
  },
  {
    id: 'res3',
    type: 'image',
    title: 'Diagrama de Componentes',
    fileName: 'components-diagram.png',
    url: 'https://images.unsplash.com/photo-1555066933-4365d14eda8c?w=800',
    fileSize: '1.8 MB',
    uploadedBy: '1',
    uploadedAt: new Date().toISOString(),
    courseId: '1',
  },
  {
    id: 'res4',
    type: 'pdf',
    title: 'Documentación de TypeScript',
    fileName: 'typescript-docs.pdf',
    url: '#',
    fileSize: '5.4 MB',
    uploadedBy: '2',
    uploadedAt: new Date().toISOString(),
    courseId: '2',
  },
  {
    id: 'res5',
    type: 'video',
    title: 'Tutorial de Node.js',
    fileName: 'node-tutorial.mp4',
    url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    fileSize: '3.1 MB',
    uploadedBy: '2',
    uploadedAt: new Date().toISOString(),
    courseId: '2',
  },
];

const normalizar = (raw: unknown): Resource => {
  const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    id: toId(readField(item, 'id')),
    type:
      (readField<ResourceType>(item, 'type', 'tipo') as ResourceType) || 'file',
    title:
      readField<string>(item, 'title', 'titulo') || '',
    fileName:
      readField<string>(item, 'fileName', 'nombre_archivo') || '',
    url: readField<string>(item, 'url') || '',
    fileSize:
      readField<string>(item, 'fileSize', 'tamano_archivo') || '',
    uploadedBy: toId(readField(item, 'uploadedBy', 'subido_por')),
    uploadedAt:
      readField<string>(item, 'uploadedAt', 'fecha_subida') ||
      new Date().toISOString(),
    courseId:
      toId(readField(item, 'courseId', 'curso_id')) || undefined,
  };
};

const normalizarLista = (raw: unknown[]): Resource[] =>
  raw
    .filter((item) => !!item && typeof item === 'object')
    .map(normalizar);

const leerLocal = (): Resource[] => {
  const stored = localStorage.getItem(RESOURCES_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return normalizarLista(parsed);
    } catch {
      // Si el contenido local está corrupto, se reinicia con los mocks.
    }
  }

  localStorage.setItem(RESOURCES_STORAGE_KEY, JSON.stringify(mockResources));
  return mockResources.map((resource) => ({ ...resource }));
};

const guardarLocal = (resources: Resource[]): void => {
  localStorage.setItem(RESOURCES_STORAGE_KEY, JSON.stringify(resources));
};

/**
 * Servicio de recursos.
 *
 * Backend esperado:
 *   GET    /recursos
 *   GET    /recursos?tipo=video&cursoId=1&subidoPor=1
 *   GET    /recursos/:id
 *   POST   /recursos
 *   DELETE /recursos/:id
 *
 * Los cuerpos se envían en snake_case. Las respuestas se aceptan en
 * camelCase o snake_case.
 */
export const resourceService = {
  getAllResources: async (): Promise<Resource[]> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>('/recursos');
      return normalizarLista(Array.isArray(data) ? data : []);
    }
    return leerLocal();
  },

  getResourcesByType: async (type: ResourceType): Promise<Resource[]> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>(`/recursos${buildQuery({ tipo: type })}`);
      return normalizarLista(Array.isArray(data) ? data : []);
    }
    return leerLocal().filter((resource) => resource.type === type);
  },

  getResourcesByCourse: async (courseId: string): Promise<Resource[]> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>(
        `/recursos${buildQuery({ cursoId: courseId })}`,
      );
      return normalizarLista(Array.isArray(data) ? data : []);
    }
    return leerLocal().filter((resource) => resource.courseId === courseId);
  },

  getResourcesByUploader: async (uploaderId: string): Promise<Resource[]> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown[]>(
        `/recursos${buildQuery({ subidoPor: uploaderId })}`,
      );
      return normalizarLista(Array.isArray(data) ? data : []);
    }
    return leerLocal().filter((resource) => resource.uploadedBy === uploaderId);
  },

  getResourceById: async (id: string): Promise<Resource | undefined> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>(`/recursos/${id}`);
      return data ? normalizar(data) : undefined;
    }
    return leerLocal().find((resource) => resource.id === id);
  },

  uploadResource: async (
    resource: Omit<Resource, 'id' | 'uploadedAt'>,
  ): Promise<Resource> => {
    if (isApiEnabled()) {
      const data = await apiRequest<unknown>('/recursos', {
        method: 'POST',
        body: {
          tipo: resource.type,
          titulo: resource.title,
          nombre_archivo: resource.fileName,
          url: resource.url,
          tamano_archivo: resource.fileSize,
          subido_por: resource.uploadedBy,
          curso_id: resource.courseId,
        },
      });
      return normalizar(data);
    }

    const resources = leerLocal();
    const nuevo: Resource = {
      ...resource,
      id: Date.now().toString(),
      uploadedAt: new Date().toISOString(),
    };
    guardarLocal([...resources, nuevo]);
    return nuevo;
  },

  deleteResource: async (id: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/recursos/${id}`, { method: 'DELETE' });
      return true;
    }

    const resources = leerLocal();
    const filtered = resources.filter((resource) => resource.id !== id);
    if (filtered.length === resources.length) return false;

    guardarLocal(filtered);
    return true;
  },

  uploadFile: async (
    file: File,
    type: ResourceType,
    courseId?: string,
    uploadedBy: string = 'current_user',
  ): Promise<Resource> => {
    if (isApiEnabled()) {
      const form = new FormData();
      form.append('file', file);
      form.append('tipo', type);
      if (courseId) form.append('curso_id', courseId);
      if (uploadedBy) form.append('subido_por', uploadedBy);

      const data = await apiRequest<unknown>('/recursos/upload', {
        method: 'POST',
        body: form,
      });
      return normalizar(data);
    }

    const resource: Omit<Resource, 'id' | 'uploadedAt'> = {
      type,
      title: file.name,
      fileName: file.name,
      url: URL.createObjectURL(file),
      fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      uploadedBy,
      courseId,
    };

    return resourceService.uploadResource(resource);
  },

  simulateFileUpload: async (
    file: File,
    type: ResourceType,
    courseId?: string,
    uploadedBy: string = 'current_user',
  ): Promise<Resource> => {
    // Se conserva por compatibilidad: ahora sube el archivo de verdad al
    // backend cuando la API está habilitada.
    await new Promise((resolve) => setTimeout(resolve, 400));
    return resourceService.uploadFile(file, type, courseId, uploadedBy);
  },

  resetToMockData: (): void => {
    localStorage.setItem(RESOURCES_STORAGE_KEY, JSON.stringify(mockResources));
  },
};
