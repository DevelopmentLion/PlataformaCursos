import React, { useState } from 'react';
import { Container, TextField, Box, Typography, Chip } from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import CourseList from '../components/CourseList';
import { courseService } from '../services/courseService';

const Search: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = ['Todos', 'Desarrollo Web', 'Data Science', 'Diseño', 'DevOps', 'Herramientas'];
  const courses = courseService.getAllCourses();

  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.instructor.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = !selectedCategory || selectedCategory === 'Todos' || course.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ mb: 4 }}>
        <TextField
          fullWidth
          placeholder="Buscar cursos..."
          variant="outlined"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          slotProps={{
            input: {
              startAdornment: <SearchIcon sx={{ mr: 1, color: '#00FF00' }} />,
            },
          }}
          sx={{
            backgroundColor: '#1A1A1A',
            '& .MuiOutlinedInput-root': {
              color: '#FFFFFF',
              '& fieldset': {
                borderColor: '#00FF00',
                borderWidth: 2,
                borderRadius: 2,
              },
              '&:hover fieldset': {
                borderColor: '#00FF00',
              },
              '&.Mui-focused fieldset': {
                borderColor: '#00FF00',
                boxShadow: '0 0 10px #00FF00',
              },
            },
          }}
        />
      </Box>

      <Box sx={{ mb: 4, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {categories.map((category) => (
          <Chip
            key={category}
            label={category}
            onClick={() => setSelectedCategory(category === selectedCategory ? null : category)}
            sx={{
              cursor: 'pointer',
              backgroundColor: selectedCategory === category ? '#00FF00' : '#1A1A1A',
              color: selectedCategory === category ? '#000000' : '#FFFFFF',
              border: '1px solid #00FF00',
              '&:hover': {
                backgroundColor: selectedCategory === category ? '#00CC00' : '#2A2A2A',
              },
            }}
          />
        ))}
      </Box>

      <Typography variant="h6" sx={{ mb: 3, color: '#FFFFFF' }}>
        {filteredCourses.length} {filteredCourses.length === 1 ? 'curso encontrado' : 'cursos encontrados'}
      </Typography>

      <CourseList courses={filteredCourses} />
    </Container>
  );
};

export default Search;
