import { UserRole } from '../types/user';

/** Ruta del panel principal según el rol del usuario. */
export const DASHBOARD_PATHS: Record<UserRole, string> = {
  super_admin: '/admin/super',
  instructor: '/admin/instructor',
  student: '/dashboard',
};

/** Roles con acceso a las herramientas de gestión de cursos. */
export const COURSE_MANAGER_ROLES: UserRole[] = ['super_admin', 'instructor'];

/** Devuelve el panel que corresponde al rol; sin sesión manda al login. */
export const getDashboardPath = (role?: UserRole | null): string =>
  role ? DASHBOARD_PATHS[role] : '/login';
