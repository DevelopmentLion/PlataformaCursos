import { Course } from '../types/course';
import { mockCourses } from './mockData';

const COURSES_STORAGE_KEY = 'courses';

export const courseService = {
  getAllCourses: (): Course[] => {
    const stored = localStorage.getItem(COURSES_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    // Inicializar con datos mock si no hay nada en localStorage
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(mockCourses));
    return mockCourses;
  },

  getCourseById: (id: string): Course | undefined => {
    const courses = courseService.getAllCourses();
    return courses.find((course) => course.id === id);
  },

  createCourse: (course: Omit<Course, 'id'>): Course => {
    const courses = courseService.getAllCourses();
    const newCourse: Course = {
      ...course,
      id: Date.now().toString(),
    };
    courses.push(newCourse);
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(courses));
    return newCourse;
  },

  updateCourse: (id: string, updates: Partial<Course>): Course | null => {
    const courses = courseService.getAllCourses();
    const index = courses.findIndex((course) => course.id === id);
    if (index === -1) return null;
    
    courses[index] = { ...courses[index], ...updates };
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(courses));
    return courses[index];
  },

  deleteCourse: (id: string): boolean => {
    const courses = courseService.getAllCourses();
    const filtered = courses.filter((course) => course.id !== id);
    
    if (filtered.length === courses.length) return false;
    
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  resetToMockData: (): void => {
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(mockCourses));
  },
};
