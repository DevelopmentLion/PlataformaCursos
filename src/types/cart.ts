import { Course } from './course';

export interface CartItem extends Course {
  quantity: number;
}
