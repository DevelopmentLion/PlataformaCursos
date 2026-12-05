import { Course, CourseSection } from '../types/course';
import { mockCourses } from './mockData';
import { apiRequest, buildQuery, isApiEnabled, readField, toId } from './apiClient';

const COURSES_STORAGE_KEY = 'courses';

const toNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeSection = (raw: unknown): CourseSection => {
  const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    id: toId(readField(item, 'id')),
    title: String(readField(item, 'title') ?? readField(item, 'titulo') ?? ''),
    lessonsCount: toNumber(
      readField(item, 'lessonsCount') ?? readField(item, 'lecciones_count'),
    ),
    duration: String(readField(item, 'duration') ?? readField(item, 'duracion') ?? ''),
  };
};

/** Normaliza una respuesta del backend o un registro local al tipo Course. */
export const normalizeCourse = (raw: unknown): Course => {
  const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const objectives =
    readField<unknown[]>(item, 'learningObjectives') ??
    readField<unknown[]>(item, 'learning_objectives');
  const sections =
    readField<unknown[]>(item, 'sections') ?? readField<unknown[]>(item, 'secciones');
  const levelRaw = readField<string>(item, 'level') ?? readField<string>(item, 'nivel');

  return {
    id: toId(readField(item, 'id')),
    title: String(readField(item, 'title') ?? readField(item, 'titulo') ?? ''),
    description: String(
      readField(item, 'description') ?? readField(item, 'descripcion') ?? '',
    ),
    instructor: String(readField(item, 'instructor') ?? ''),
    thumbnail: String(
      readField(item, 'thumbnail') ?? readField(item, 'portada_url') ?? '',
    ),
    price: toNumber(readField(item, 'price') ?? readField(item, 'precio')),
    rating: toNumber(readField(item, 'rating')),
    reviewsCount: toNumber(
      readField(item, 'reviewsCount') ?? readField(item, 'reviews_count'),
    ),
    studentsCount: toNumber(
      readField(item, 'studentsCount') ?? readField(item, 'students_count'),
    ),
    duration: String(readField(item, 'duration') ?? readField(item, 'duracion') ?? ''),
    lecturesCount: toNumber(
      readField(item, 'lecturesCount') ?? readField(item, 'lectures_count'),
    ),
    category: String(readField(item, 'category') ?? readField(item, 'categoria') ?? ''),
    level: ((levelRaw || 'Beginner') as Course['level']),
    language: String(readField(item, 'language') ?? readField(item, 'idioma') ?? 'Español'),
    lastUpdated: String(
      readField(item, 'lastUpdated') ?? readField(item, 'fecha_actualizacion') ?? '',
    ),
    bestseller: Boolean(readField(item, 'bestseller')),
    modality: String(
      readField(item, 'modality') ?? readField(item, 'modalidad') ?? 'En línea',
    ),
    learningObjectives: Array.isArray(objectives)
      ? objectives.map((objective) => String(objective))
      : [],
    sections: Array.isArray(sections) ? sections.map(normalizeSection) : [],
    fullDescription: String(
      readField(item, 'fullDescription') ?? readField(item, 'descripcion_larga') ?? '',
    ),
  };
};

const readLocal = (): Course[] => {
  const stored = localStorage.getItem(COURSES_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed.map(normalizeCourse);
    } catch {
      // Si el contenido local está corrupto, se continúa con los valores por defecto.
    }
  }

  // En modo API los datos reales vienen del backend; no se deben sembrar mocks.
  if (isApiEnabled()) return [];

  localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(mockCourses));
  return mockCourses.map((course) => ({ ...course }));
};

const writeLocal = (courses: Course[]): void => {
  localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(courses));
};

const upsertLocal = (course: Course): void => {
  const courses = readLocal();
  const index = courses.findIndex((item) => item.id === course.id);
  if (index >= 0) {
    courses[index] = course;
  } else {
    courses.push(course);
  }
  writeLocal(courses);
};

/**
 * Servicio de cursos.
 *
 * - Con `REACT_APP_API_URL` definido, los datos se cargan desde D1 en el
 *   arranque (`refreshFromApi`) y las escrituras se envían al backend.
 * - Sin API, se conserva el respaldo en localStorage con datos demo.
 */
export const courseService = {
  getAllCourses: (): Course[] => readLocal(),

  getCourseById: (id: string): Course | undefined =>
    readLocal().find((course) => course.id === id),

  /** Reemplaza la caché local con los cursos del backend. */
  refreshFromApi: async (): Promise<Course[]> => {
    if (!isApiEnabled()) return readLocal();

    const collected: Course[] = [];
    const pageSize = 100;
    let offset = 0;

    // El backend limita a 100 filas por página; se pagina hasta agotar.
    for (let guard = 0; guard < 100; guard += 1) {
      const data = await apiRequest<unknown[]>(
        `/cursos${buildQuery({ limit: pageSize, offset })}`,
      );
      const page = Array.isArray(data) ? data.map(normalizeCourse) : [];
      collected.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }

    writeLocal(collected);
    return collected;
  },

  createCourse: async (course: Omit<Course, 'id'>): Promise<Course> => {
    if (isApiEnabled()) {
      const created = await apiRequest<unknown>('/cursos', {
        method: 'POST',
        body: {
          title: course.title,
          description: course.description,
          instructor: course.instructor,
          thumbnail: course.thumbnail,
          price: course.price,
          duration: course.duration,
          category: course.category,
          level: course.level,
          language: course.language,
          bestseller: course.bestseller ?? false,
          fullDescription: course.fullDescription,
          learningObjectives: course.learningObjectives,
        },
      });
      const normalized = normalizeCourse(created);
      upsertLocal(normalized);
      return normalized;
    }

    const courses = readLocal();
    const newCourse: Course = { ...course, id: Date.now().toString() };
    writeLocal([...courses, newCourse]);
    return newCourse;
  },

  updateCourse: async (id: string, updates: Partial<Course>): Promise<Course | null> => {
    if (isApiEnabled()) {
      const updated = await apiRequest<unknown>(`/cursos/${id}`, {
        method: 'PATCH',
        body: updates,
      });
      const normalized = normalizeCourse(updated);
      upsertLocal(normalized);
      return normalized;
    }

    const courses = readLocal();
    const index = courses.findIndex((course) => course.id === id);
    if (index === -1) return null;

    const updated = { ...courses[index], ...updates };
    courses[index] = updated;
    writeLocal(courses);
    return updated;
  },

  deleteCourse: async (id: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/cursos/${id}`, { method: 'DELETE' });
      writeLocal(readLocal().filter((course) => course.id !== id));
      return true;
    }

    const courses = readLocal();
    const filtered = courses.filter((course) => course.id !== id);
    if (filtered.length === courses.length) return false;

    writeLocal(filtered);
    return true;
  },

  resetToMockData: (): void => {
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(mockCourses));
  },
};
