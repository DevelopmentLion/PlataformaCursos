import React from 'react';
import { Card, CardMedia, CardContent, Typography, Box, Chip, Button, IconButton } from '@mui/material';
import { Star, ShoppingCart, StarBorder } from '@mui/icons-material';
import { Course } from '../types/course';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

interface CourseCardProps {
  course: Course;
  showAddToCart?: boolean;
  hidePrice?: boolean;
}

const CourseCard: React.FC<CourseCardProps> = ({ course, showAddToCart = false, hidePrice = false }) => {
  const navigate = useNavigate();
  const { addToCart, toggleSaveCourse, isCourseSaved } = useCart();
  const saved = isCourseSaved(course.id);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart({ ...course, quantity: 1 });
  };

  const handleToggleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSaveCourse(course.id);
  };

  return (
    <Card
      sx={{
        maxWidth: 345,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 4,
        },
      }}
      onClick={() => navigate(`/course/${course.id}`)}
    >
      <Box sx={{ position: 'relative' }}>
        <CardMedia
          component="img"
          height="180"
          image={course.thumbnail}
          alt={course.title}
        />
        {course.bestseller && (
          <Chip
            label="Bestseller"
            color="primary"
            size="small"
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              backgroundColor: '#00E5FF',
              color: '#000000',
              fontWeight: 'bold',
              boxShadow: '0 0 10px #00E5FF',
            }}
          />
        )}
        <IconButton
          onClick={handleToggleSave}
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            '&:hover': {
              backgroundColor: 'rgba(0, 0, 0, 0.9)',
            },
          }}
        >
          {saved ? <Star sx={{ color: '#00FF00', textShadow: '0 0 5px #00FF00' }} /> : <StarBorder sx={{ color: '#666' }} />}
        </IconButton>
      </Box>
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography
          gutterBottom
          variant="h6"
          component="div"
          sx={{
            fontWeight: 600,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {course.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {course.instructor}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mr: 1 }}>
            <Star sx={{ fontSize: 16, color: '#00FF00', textShadow: '0 0 5px #00FF00' }} />
            <Typography variant="body2" sx={{ ml: 0.5, fontWeight: 'bold', color: '#00FF00' }}>
              {course.rating.toFixed(1)}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            ({course.reviewsCount.toLocaleString()})
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {course.duration} • {course.lecturesCount} clases
        </Typography>
        {!hidePrice && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 'auto', gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              ${course.price}
            </Typography>
            <Button
              variant="outlined"
              size="small"
              startIcon={<ShoppingCart />}
              onClick={handleAddToCart}
              sx={{
                backgroundColor: '#1A1A1A',
                borderColor: '#00FF00',
                color: '#00FF00',
                fontWeight: 'bold',
                '&:hover': {
                  backgroundColor: '#00FF00',
                  color: '#000000',
                },
              }}
            >
              Agregar al carrito
            </Button>
          </Box>
        )}
        {showAddToCart && (
          <Button
            variant="outlined"
            fullWidth
            startIcon={<ShoppingCart />}
            onClick={handleAddToCart}
            sx={{ mt: 2 }}
          >
            Añadir al carrito
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default CourseCard;
