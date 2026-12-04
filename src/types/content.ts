export type ContentType = 'video' | 'pdf' | 'text' | 'image' | 'file';

export interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  url?: string;
  content?: string;
  duration?: string;
  fileSize?: string;
  order: number;
}

export interface Lesson {
  id: string;
  sectionId: string;
  title: string;
  order: number;
  content: ContentItem[];
  isPreview?: boolean;
}

export interface CourseContent {
  courseId: string;
  sections: {
    id: string;
    title: string;
    lessons: Lesson[];
  }[];
}
