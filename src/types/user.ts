export type UserRole = 'super_admin' | 'instructor' | 'student';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  role: UserRole;
  createdAt?: string;
  isActive?: boolean;
  bio?: string;
  coursesCount?: number;
  studentsCount?: number;
  rating?: number;
  // Campos adicionales para perfil académico
  academicTitle?: string;
  specialization?: string;
  institution?: string;
  degree?: string;
  experience?: string;
  certifications?: string[];
  linkedin?: string;
  website?: string;
  phone?: string;
  location?: string;
  languages?: string[];
}

export interface Instructor extends User {
  role: 'instructor';
}

export interface Student extends User {
  role: 'student';
}
