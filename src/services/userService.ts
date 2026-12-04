import { User, Instructor, Student } from '../types/user';

const USERS_STORAGE_KEY = 'users';

/** Compara correos sin espacios ni mayúsculas. */
const normalizeEmail = (email: string): string => email.trim().toLowerCase();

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

export const userService = {
  getAllUsers: (): User[] => {
    const stored = localStorage.getItem(USERS_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(mockUsers));
    return mockUsers;
  },

  getUsersByRole: (role: 'super_admin' | 'instructor' | 'student'): User[] => {
    return userService.getAllUsers().filter((user) => user.role === role);
  },

  getActiveUsers: (): User[] => {
    return userService.getAllUsers().filter((user) => user.isActive);
  },

  getInstructors: (): Instructor[] => {
    return userService.getUsersByRole('instructor') as Instructor[];
  },

  getStudents: (): Student[] => {
    return userService.getUsersByRole('student') as Student[];
  },

  getUserById: (id: string): User | undefined => {
    return userService.getAllUsers().find((user) => user.id === id);
  },

  getUserByEmail: (email: string): User | undefined => {
    return userService.getAllUsers().find(
      (user) => normalizeEmail(user.email) === normalizeEmail(email),
    );
  },

  /**
   * Garantiza que las cuentas demo del login existan y conserven su rol.
   * Así las credenciales mostradas en la pantalla de acceso siguen funcionando
   * aunque el registro local se haya borrado o un admin cambiara el rol.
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
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    return restored;
  },

  createUser: (user: Omit<User, 'id'>): User => {
    const users = userService.getAllUsers();
    const newUser: User = {
      ...user,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    users.push(newUser);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    return newUser;
  },

  updateUser: (id: string, updates: Partial<User>): User | null => {
    const users = userService.getAllUsers();
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) return null;
    
    users[index] = { ...users[index], ...updates };
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    return users[index];
  },

  deleteUser: (id: string): boolean => {
    const users = userService.getAllUsers();
    const filtered = users.filter((user) => user.id !== id);
    
    if (filtered.length === users.length) return false;
    
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  toggleUserStatus: (id: string): User | null => {
    const user = userService.getUserById(id);
    if (!user) return null;

    return userService.updateUser(id, { isActive: !user.isActive });
  },

  assignInstructorRole: (id: string): User | null => {
    const user = userService.getUserById(id);
    if (!user || user.role !== 'student') return null;

    return userService.updateUser(id, {
      role: 'instructor',
      coursesCount: 0,
      studentsCount: 0,
      rating: 0,
    });
  },

  assignStudentRole: (id: string): User | null => {
    const user = userService.getUserById(id);
    if (!user || user.role !== 'instructor') return null;

    const updatedUser = { ...user, role: 'student' as const };
    delete updatedUser.coursesCount;
    delete updatedUser.studentsCount;
    delete updatedUser.rating;

    return userService.updateUser(id, updatedUser);
  },

  resetToMockData: (): void => {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(mockUsers));
  },
};
