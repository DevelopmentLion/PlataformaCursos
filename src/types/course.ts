export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  thumbnail: string;
  price: number;
  rating: number;
  reviewsCount: number;
  studentsCount: number;
  duration: string;
  lecturesCount: number;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  language: string;
  lastUpdated: string;
  bestseller?: boolean;
  modality?: string;
  learningObjectives: string[];
  sections: CourseSection[];
  fullDescription: string;
  /** Datos ampliados del instructor dueño del curso (si el backend los envía). */
  instructorId?: string;
  instructorAvatar?: string;
  instructorEmail?: string;
  instructorBio?: string;
  instructorAcademicTitle?: string;
  instructorSpecialization?: string;
  instructorInstitution?: string;
  instructorDegree?: string;
  instructorExperience?: string;
  instructorLocation?: string;
  instructorLinkedin?: string;
  instructorWebsite?: string;
  instructorLanguages?: string[];
  instructorCertifications?: string[];
  instructorRating?: number;
  instructorCoursesCount?: number;
  instructorStudentsCount?: number;
}

export interface CourseSection {
  id: string;
  title: string;
  lessonsCount: number;
  duration: string;
  /** Peso de la sección sobre el total del curso (0–100). */
  porcentaje?: number;
}

export interface Instructor {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  studentsCount: number;
  coursesCount: number;
  rating: number;
}
