import React, { useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
} from '@mui/material';
import { Add, Edit, Delete, Visibility, VideoLibrary } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { Course } from '../types/course';

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>(courseService.getAllCourses());
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; course: Course | null }>({
    open: false,
    course: null,
  });

  const handleDelete = (course: Course) => {
    setDeleteDialog({ open: true, course });
  };

  const confirmDelete = async () => {
    if (deleteDialog.course) {
      await courseService.deleteCourse(deleteDialog.course.id);
      setCourses(courseService.getAllCourses());
      setDeleteDialog({ open: false, course: null });
    }
  };

  const handleEdit = (course: Course) => {
    navigate(`/admin/courses/edit/${course.id}`);
  };

  const handleView = (course: Course) => {
    navigate(`/course/${course.id}`);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Panel de Administrador
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/admin/courses/create')}
          sx={{ py: 1.5, px: 3 }}
        >
          Crear Nuevo Curso
        </Button>
      </Box>

      {/* Estadísticas */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 3, mb: 4 }}>
        <Card>
          <CardContent>
            <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>
              {courses.length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total de Cursos
            </Typography>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#f59e0b' }}>
              {courses.filter((c) => c.bestseller).length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Bestsellers
            </Typography>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h3" sx={{ fontWeight: 'bold', color: '#10b981' }}>
              {courses.reduce((sum, c) => sum + c.studentsCount, 0).toLocaleString()}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Estudiantes Totales
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* Tabla de cursos */}
      <Paper elevation={2}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Curso</TableCell>
                <TableCell>Instructor</TableCell>
                <TableCell>Categoría</TableCell>
                <TableCell>Nivel</TableCell>
                <TableCell>Precio</TableCell>
                <TableCell>Estudiantes</TableCell>
                <TableCell>Rating</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box
                        component="img"
                        src={course.thumbnail}
                        alt={course.title}
                        sx={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 1 }}
                      />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {course.title}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>{course.instructor}</TableCell>
                  <TableCell>
                    <Chip label={course.category} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={course.level}
                      size="small"
                      color={
                        course.level === 'Beginner'
                          ? 'success'
                          : course.level === 'Intermediate'
                          ? 'info'
                          : 'warning'
                      }
                    />
                  </TableCell>
                  <TableCell>${course.price}</TableCell>
                  <TableCell>{course.studentsCount.toLocaleString()}</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <span>⭐</span>
                      {course.rating}
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => handleView(course)} title="Ver">
                      <Visibility fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleEdit(course)} title="Editar">
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => navigate(`/admin/courses/${course.id}/content`)} title="Gestionar Contenido">
                      <VideoLibrary fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleDelete(course)} title="Eliminar" color="error">
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Dialog de confirmación de eliminación */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, course: null })}>
        <DialogTitle>Confirmar Eliminación</DialogTitle>
        <DialogContent>
          ¿Estás seguro de que deseas eliminar el curso "{deleteDialog.course?.title}"? Esta acción no se puede deshacer.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, course: null })}>Cancelar</Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default AdminDashboard;
