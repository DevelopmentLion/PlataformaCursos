export type ResourceType = 'video' | 'pdf' | 'image' | 'file';

export interface Resource {
  id: string;
  type: ResourceType;
  title: string;
  fileName: string;
  url: string;
  fileSize: string;
  uploadedBy: string;
  uploadedAt: string;
  courseId?: string;
}
