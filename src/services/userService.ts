import { User, UserRole, Instructor, Student } from '../types/user';
import { apiRequest, buildQuery, isApiEnabled, readField, toId } from './apiClient';

const USERS_STORAGE_KEY = 'users';

/** Compara correos sin espacios ni mayúsculas. */
const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const toNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const mockUsers: User[] = [
  {
    id: '0',
    email: 'admin@plataforma.com',
    firstName: 'Super',
    lastName: 'Admin',
    avatar: 'https://images.unsplash.com/photo-1518791841217-8f162f221734?w=150&h=150&fit=crop',
    role: 'super_admin',
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: '1',
    email: 'docente1@plataforma.com',
    firstName: 'Juan',
    lastName: 'Pérez',
    avatar: 'https://images.unsplash.com/photo-157415863266-57b8c7739499?w=150&h=150&fit=crop',
    role: 'instructor',
    bio: 'Experto en desarrollo web con 10 años de experiencia',
    coursesCount: 3,
    studentsCount: 1500,
    rating: 4.8,
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: '2',
    email: 'docente2@plataforma.com',
    firstName: 'María',
    lastName: 'García',
    avatar: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=150&h=150&fit=crop',
    role: 'instructor',
    bio: 'Especialista en Data Science y Machine Learning',
    coursesCount: 2,
    studentsCount: 2300,
    rating: 4.9,
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: '3',
    email: 'docente3@plataforma.com',
    firstName: 'Carlos',
    lastName: 'Rodríguez',
    avatar: 'https://images.unsplash.com/photo-1534361960057-19889db9621e?w=150&h=150&fit=crop',
    role: 'instructor',
    bio: 'Profesor de diseño UI/UX y Figma',
    coursesCount: 1,
    studentsCount: 800,
    rating: 4.7,
    createdAt: new Date().toISOString(),
    isActive: false,
  },
  {
    id: '4',
    email: 'alumno1@plataforma.com',
    firstName: 'Pedro',
    lastName: 'Sánchez',
    avatar: 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?w=150&h=150&fit=crop',
    role: 'student',
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: '5',
    email: 'alumno2@plataforma.com',
    firstName: 'Ana',
    lastName: 'Martínez',
    avatar: 'https://images.unsplash.com/photo-1437622368312-923d51190f1e?w=150&h=150&fit=crop',
    role: 'student',
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: '6',
    email: 'alumno3@plataforma.com',
    firstName: 'Luis',
    lastName: 'Fernández',
    avatar: 'https://images.unsplash.com/photo-142508266369-366e49d79df6?w=150&h=150&fit=crop',
    role: 'student',
    createdAt: new Date().toISOString(),
    isActive: true,
  },
];

/** Campos opcionales que el backend devuelve en camelCase. */
const optionalUserFields: Array<keyof User> = [
  'avatar',
  'createdAt',
  'bio',
  'coursesCount',
  'studentsCount',
  'rating',
  'academicTitle',
  'specialization',
  'institution',
  'degree',
  'experience',
  'linkedin',
  'website',
  'phone',
  'location',
  'languages',
  'certifications',
];

/** Normaliza un registro del backend o de localStorage al tipo User. */
export const normalizeUser = (raw: unknown): User => {
  const item = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const roleRaw = String(readField(item, 'role', 'rol') ?? 'student');
  const role: UserRole = (['super_admin', 'instructor', 'student'] as UserRole[]).includes(
    roleRaw as UserRole,
  )
    ? (roleRaw as UserRole)
    : 'student';

  const isActiveValue = readField<unknown>(item, 'isActive');
  const estado = readField<unknown>(item, 'estado', 'status');

  const user: User = {
    id: toId(readField(item, 'id')),
    email: String(readField(item, 'email') ?? ''),
    firstName: String(readField(item, 'firstName') ?? readField(item, 'nombres') ?? ''),
    lastName: String(readField(item, 'lastName') ?? readField(item, 'apellidos') ?? ''),
    role,
    isActive:
      isActiveValue !== undefined
        ? Boolean(isActiveValue)
        : estado !== undefined
        ? estado === 'activo'
        : true,
  };

  optionalUserFields.forEach((key) => {
    const value = item[key as string];
    if (value !== undefined && value !== null && value !== '') {
      (user as unknown as Record<string, unknown>)[key as string] = value;
    }
  });

  // Algunos campos pueden venir con nombres alternativos.
  if (!user.avatar) {
    const avatar = readField<string>(item, 'avatar_url');
    if (avatar) user.avatar = avatar;
  }
  if (user.coursesCount === undefined && item.courses_count !== undefined) {
    user.coursesCount = toNumber(item.courses_count);
  }
  if (user.studentsCount === undefined && item.students_count !== undefined) {
    user.studentsCount = toNumber(item.students_count);
  }

  return user;
};

const readLocal = (): User[] => {
  const stored = localStorage.getItem(USERS_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed.map(normalizeUser);
    } catch {
      // Si el contenido local está corrupto, se continúa con los valores por defecto.
    }
  }

  // En modo API los datos reales vienen del backend; no se deben sembrar mocks.
  if (isApiEnabled()) return [];

  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(mockUsers));
  return mockUsers.map((user) => ({ ...user }));
};

const writeLocal = (users: User[]): void => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

const upsertLocal = (user: User): void => {
  const users = readLocal();
  const index = users.findIndex((item) => item.id === user.id);
  if (index >= 0) {
    users[index] = user;
  } else {
    users.push(user);
  }
  writeLocal(users);
};

/** Construye el cuerpo PATCH/POST que entiende el backend. */
const buildUserBody = (updates: Partial<User>): Record<string, unknown> => {
  const body: Record<string, unknown> = {};

  if (updates.firstName !== undefined) body.firstName = updates.firstName;
  if (updates.lastName !== undefined) body.lastName = updates.lastName;
  if (updates.email !== undefined) body.email = updates.email;
  if (updates.avatar !== undefined) body.avatar = updates.avatar;
  if (updates.role !== undefined) body.role = updates.role;
  if (updates.isActive !== undefined) body.isActive = updates.isActive;
  if (updates.bio !== undefined) body.bio = updates.bio;
  if (updates.academicTitle !== undefined) body.academicTitle = updates.academicTitle;
  if (updates.specialization !== undefined) body.specialization = updates.specialization;
  if (updates.institution !== undefined) body.institution = updates.institution;
  if (updates.degree !== undefined) body.degree = updates.degree;
  if (updates.experience !== undefined) body.experience = updates.experience;
  if (updates.linkedin !== undefined) body.linkedin = updates.linkedin;
  if (updates.website !== undefined) body.website = updates.website;
  if (updates.phone !== undefined) body.phone = updates.phone;
  if (updates.location !== undefined) body.location = updates.location;
  if (updates.languages !== undefined) body.languages = JSON.stringify(updates.languages);
  if (updates.certifications !== undefined) {
    body.certifications = JSON.stringify(updates.certifications);
  }

  return body;
};

/** Contraseña temporal para cuentas creadas sin contraseña (p. ej. Google). */
const generatePassword = (): string =>
  `edu-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;

/**
 * Servicio de usuarios.
 *
 * - Con `REACT_APP_API_URL` definido, los datos se cargan desde D1 en el
 *   arranque (`refreshFromApi`) y las escrituras se envían al backend.
 * - Sin API, se conserva el respaldo en localStorage con datos demo.
 */
export const userService = {
  getAllUsers: (): User[] => readLocal(),

  getUsersByRole: (role: UserRole): User[] =>
    readLocal().filter((user) => user.role === role),

  getActiveUsers: (): User[] => readLocal().filter((user) => user.isActive),

  getInstructors: (): Instructor[] =>
    userService.getUsersByRole('instructor') as Instructor[],

  getStudents: (): Student[] => userService.getUsersByRole('student') as Student[],

  getUserById: (id: string): User | undefined =>
    readLocal().find((user) => user.id === id),

  getUserByEmail: (email: string): User | undefined =>
    readLocal().find((user) => normalizeEmail(user.email) === normalizeEmail(email)),

  /** Reemplaza la caché local con los usuarios del backend. */
  refreshFromApi: async (): Promise<User[]> => {
    if (!isApiEnabled()) return readLocal();

    const collected: User[] = [];
    const pageSize = 100;
    let offset = 0;

    // El backend limita a 100 filas por página; se pagina hasta agotar.
    for (let guard = 0; guard < 100; guard += 1) {
      const data = await apiRequest<unknown[]>(
        `/usuarios${buildQuery({ limit: pageSize, offset })}`,
      );
      const page = Array.isArray(data) ? data.map(normalizeUser) : [];
      collected.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }

    writeLocal(collected);
    return collected;
  },

  /**
   * Garantiza que las cuentas demo del login existan y conserven su rol.
   * Solo se usa en el respaldo local (sin API).
   */
  restoreDemoUser: (email: string): User | null => {
    const demo = mockUsers.find(
      (user) => normalizeEmail(user.email) === normalizeEmail(email),
    );
    if (!demo) return null;

    const users = userService.getAllUsers();
    const index = users.findIndex(
      (user) => normalizeEmail(user.email) === normalizeEmail(email),
    );
    const current = index >= 0 ? users[index] : null;

    // Una cuenta desactivada por el admin no debe poder iniciar sesión.
    if (current && current.isActive === false) return null;

    const restored: User = current
      ? {
          ...current,
          firstName: demo.firstName,
          lastName: demo.lastName,
          role: demo.role,
          isActive: true,
        }
      : { ...demo };

    if (index >= 0) {
      users[index] = restored;
    } else {
      users.push(restored);
    }
    writeLocal(users);
    return restored;
  },

  createUser: async (user: Omit<User, 'id'>, password?: string): Promise<User> => {
    if (isApiEnabled()) {
      const created = await apiRequest<unknown>('/usuarios', {
        method: 'POST',
        body: {
          ...buildUserBody(user),
          password: password || generatePassword(),
        },
      });
      const normalized = normalizeUser(created);
      upsertLocal(normalized);
      return normalized;
    }

    const users = readLocal();
    const newUser: User = {
      ...user,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    writeLocal([...users, newUser]);
    return newUser;
  },

  updateUser: async (id: string, updates: Partial<User>): Promise<User | null> => {
    if (isApiEnabled()) {
      const updated = await apiRequest<unknown>(`/usuarios/${id}`, {
        method: 'PATCH',
        body: buildUserBody(updates),
      });
      const normalized = normalizeUser(updated);
      upsertLocal(normalized);
      return normalized;
    }

    const users = readLocal();
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) return null;

    users[index] = { ...users[index], ...updates };
    writeLocal(users);
    return users[index];
  },

  deleteUser: async (id: string): Promise<boolean> => {
    if (isApiEnabled()) {
      await apiRequest<unknown>(`/usuarios/${id}`, { method: 'DELETE' });
      writeLocal(readLocal().filter((user) => user.id !== id));
      return true;
    }

    const users = readLocal();
    const filtered = users.filter((user) => user.id !== id);
    if (filtered.length === users.length) return false;

    writeLocal(filtered);
    return true;
  },

  toggleUserStatus: async (id: string): Promise<User | null> => {
    const user = userService.getUserById(id);
    if (!user) return null;

    return userService.updateUser(id, { isActive: !user.isActive });
  },

  assignInstructorRole: async (id: string): Promise<User | null> => {
    const user = userService.getUserById(id);
    if (!user || user.role !== 'student') return null;

    return userService.updateUser(id, {
      role: 'instructor',
      coursesCount: 0,
      studentsCount: 0,
      rating: 0,
    });
  },

  assignStudentRole: async (id: string): Promise<User | null> => {
    const user = userService.getUserById(id);
    if (!user || user.role !== 'instructor') return null;

    return userService.updateUser(id, { role: 'student' });
  },

  resetToMockData: (): void => {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(mockUsers));
  },
};
