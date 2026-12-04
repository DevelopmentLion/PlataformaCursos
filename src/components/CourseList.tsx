import React from 'react';
import { Typography, Box } from '@mui/material';
import { Course } from '../types/course';
import CourseCard from './CourseCard';

interface CourseListProps {
  courses: Course[];
  title?: string;
}

const CourseList: React.FC<CourseListProps> = ({ courses, title }) => {
  if (courses.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h6" color="text.secondary">
          No se encontraron cursos
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ py: 4 }}>
      {title && (
        <Typography variant="h5" sx={{ mb: 3, fontWeight: 'bold' }}>
          {title}
        </Typography>
      )}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' },
        gap: 3 
      }}>
        {courses.map((course) => (
          <CourseCard course={course} key={course.id} />
        ))}
      </Box>
    </Box>
  );
};

export default CourseList;
