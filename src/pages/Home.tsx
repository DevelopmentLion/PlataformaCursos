import React, { useState } from 'react';
import { Container, Typography, Box, Button, Chip, TextField, IconButton } from '@mui/material';
import { ArrowForward, Search as SearchIcon } from '@mui/icons-material';
import CourseList from '../components/CourseList';
import { courseService, getBestsellerCourses } from '../services/courseService';
import { useNavigate } from 'react-router-dom';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const courses = courseService.getAllCourses();
  const bestsellers = getBestsellerCourses(courses).map((course) => ({
    ...course,
    bestseller: true,
  }));
  const recentCourses = courses.slice(0, 4);

  const categories = [
    { id: 'all', label: 'Todos' },
    { id: 'Desarrollo Web', label: 'Desarrollo Web' },
    { id: 'Data Science', label: 'Data Science' },
    { id: 'Diseño', label: 'Diseño' },
    { id: 'DevOps', label: 'DevOps' },
    { id: 'Herramientas', label: 'Herramientas' },
    { id: 'Marketing', label: 'Marketing' },
    { id: 'Negocios', label: 'Negocios' },
    { id: 'Fotografía', label: 'Fotografía' },
    { id: 'Música', label: 'Música' },
  ];

  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (categoryId === 'all') {
      navigate('/search');
    } else {
      navigate(`/search?category=${categoryId}`);
    }
  };

  return (
    <Box>
      <Box
        sx={{
          backgroundColor: '#0D0D0D',
          py: 4,
          borderBottom: '2px solid #00FF00',
        }}
      >
        <Container maxWidth="lg">
          <Typography
            variant="h3"
            sx={{
              fontWeight: 'bold',
              mb: 1,
              color: '#00FF00',
              textAlign: 'center',
              fontSize: { xs: '1.75rem', md: '2.5rem' },
            }}
            className="glowing-text"
          >
            EduNova - Aprende sin límites
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2, textAlign: 'center' }}>
            Comienza desde $9.99. Cancela cuando quieras.
          </Typography>

          <Box sx={{ maxWidth: 600, mb: 2 }}>
            <TextField
              fullWidth
              placeholder="Buscar cursos..."
              variant="outlined"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery) {
                  navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
                }
              }}
              sx={{
                backgroundColor: '#1A1A1A',
                borderRadius: 2,
                '& .MuiOutlinedInput-root': {
                  color: '#FFFFFF',
                  '& fieldset': {
                    borderColor: '#00FF00',
                    borderWidth: 2,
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
              slotProps={{
                input: {
                  endAdornment: (
                    <IconButton 
                      onClick={() => searchQuery && navigate(`/search?q=${encodeURIComponent(searchQuery)}`)}
                      sx={{ color: '#00FF00' }}
                    >
                      <SearchIcon />
                    </IconButton>
                  ),
                },
              }}
            />
          </Box>

          <Button
            variant="contained"
            size="medium"
            sx={{ py: 0.75, px: 3, backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold', '&:hover': { backgroundColor: '#00CC00' } }}
          >
            Explorar cursos
          </Button>
        </Container>
      </Box>

      {/* Menú de Categorías */}
      <Box sx={{ backgroundColor: '#1A1A1A', borderBottom: '1px solid #333', py: 3 }}>
        <Container maxWidth="xl">
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: '#00E5FF', textShadow: '0 0 10px #00E5FF' }}>
            Explorar por Categoría
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {categories.map((category) => (
              <Chip
                key={category.id}
                label={category.label}
                onClick={() => handleCategoryClick(category.id)}
                sx={{
                  px: 2,
                  py: 1.5,
                  fontSize: '0.95rem',
                  backgroundColor: selectedCategory === category.id ? '#00FF00' : '#2A2A2A',
                  color: selectedCategory === category.id ? '#000000' : '#FFFFFF',
                  border: selectedCategory === category.id ? '2px solid #00FF00' : '1px solid #333',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  '&:hover': {
                    backgroundColor: selectedCategory === category.id ? '#00CC00' : '#333',
                    boxShadow: selectedCategory === category.id ? '0 0 15px #00FF00' : 'none',
                  },
                }}
              />
            ))}
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 6 }}>
        <CourseList courses={bestsellers} title="Cursos más vendidos" />

        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, mb: 6 }}>
          <Button endIcon={<ArrowForward />}>Ver todos los cursos más vendidos</Button>
        </Box>

        <CourseList courses={recentCourses} title="Cursos nuevos" />

        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Button endIcon={<ArrowForward />}>Ver todos los cursos nuevos</Button>
        </Box>
      </Container>
    </Box>
  );
};

export default Home;
