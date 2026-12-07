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
  Avatar,
  Alert,
  LinearProgress,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Add, Book, People, TrendingUp, Visibility, Edit, Delete, VideoLibrary, School } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { userService } from '../services/userService';
import { inscripcionService } from '../services/inscripcionService';
import { useAuth } from '../context/AuthContext';
import { Student } from '../types/user';
import { Inscripcion } from '../types/inscripcion';
import { Course } from '../types/course';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const InstructorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // Fuerza recalcular la lista de cursos después de eliminar uno.
  const [, setCourseRevision] = useState(0);

  // Obtener cursos del instructor actual (por id y, si falta, por nombre).
  const allCourses = courseService.getAllCourses();
  const instructorName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
  const instructorCourses = allCourses.filter((course) =>
    user?.id && course.instructorId
      ? course.instructorId === user.id
      : course.instructor === instructorName,
  );

  // Obtener estudiantes de los cursos del instructor
  const allStudents = userService.getStudents();
  const instructorEnrollments = inscripcionService
    .getAll()
    .filter(
      (inscripcion) =>
        inscripcion.estado !== 'cancelada' &&
        instructorCourses.some((course) => course.id === inscripcion.cursoId),
    );
  const instructorStudents = allStudents.filter((student) =>
    instructorEnrollments.some((inscripcion) => inscripcion.usuarioId === student.id),
  );

  const getStudentEnrollments = (studentId: string): Inscripcion[] =>
    instructorEnrollments.filter((inscripcion) => inscripcion.usuarioId === studentId);

  const getStudentAverageProgress = (studentId: string): number => {
    const enrollments = getStudentEnrollments(studentId);
    if (enrollments.length === 0) return 0;
    return Math.round(
      enrollments.reduce((sum, inscripcion) => sum + inscripcion.progreso, 0) /
        enrollments.length,
    );
  };

  const openDeleteDialog = (course: Course) => {
    setDeleteError('');
    setDeletingCourse(false);
    setDeleteTarget(course);
  };

  const closeDeleteDialog = () => {
    if (deletingCourse) return;
    setDeleteTarget(null);
    setDeleteError('');
  };

  const confirmDeleteCourse = async () => {
    if (!deleteTarget) return;

    setDeletingCourse(true);
    setDeleteError('');
    try {
      await courseService.deleteCourse(deleteTarget.id);
      setCourseRevision((revision) => revision + 1);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'No se pudo eliminar el curso. Inténtalo de nuevo.',
      );
    } finally {
      setDeletingCourse(false);
    }
  };

  const totalStudents = instructorStudents.length;
  const avgProgress =
    instructorEnrollments.length > 0
      ? Math.round(
          instructorEnrollments.reduce((sum, inscripcion) => sum + inscripcion.progreso, 0) /
            instructorEnrollments.length,
        )
      : 0;

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
            Panel de Instructor
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Bienvenido, {user?.firstName} {user?.lastName}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<VideoLibrary />}
            onClick={() => navigate('/admin/resources')}
            sx={{ borderColor: '#00E5FF', color: '#00E5FF' }}
          >
            Recursos
          </Button>
          <Button
            variant="outlined"
            startIcon={<School />}
            onClick={() => navigate('/admin/instructor/profile')}
            sx={{ borderColor: '#00FF00', color: '#00FF00' }}
          >
            Mi Perfil
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/admin/courses/create')}
            sx={{ py: 1.5, px: 3 }}
          >
            Crear Nuevo Curso
          </Button>
        </Box>
      </Box>

      {/* Estadísticas del instructor */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 3, mb: 4 }}>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Book sx={{ fontSize: 40, color: '#1e3a8a' }} />
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                  {instructorCourses.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Mis Cursos
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <People sx={{ fontSize: 40, color: '#10b981' }} />
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                  {totalStudents}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Mis Alumnos
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <TrendingUp sx={{ fontSize: 40, color: '#f59e0b' }} />
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                  {avgProgress}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Progreso Promedio
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Paper elevation={2}>
        <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
          <Tab label="Mis Cursos" />
          <Tab label="Mis Alumnos" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Gestión de Mis Cursos
            </Typography>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => navigate('/admin/courses/create')}
            >
              Crear Curso
            </Button>
          </Box>

          {instructorCourses.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Book sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
              <Typography variant="h6" sx={{ mb: 2 }}>
                No tienes cursos creados
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Comienza creando tu primer curso
              </Typography>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => navigate('/admin/courses/create')}
              >
                Crear Mi Primer Curso
              </Button>
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              {instructorCourses.map((course) => (
                <Card key={course.id} sx={{ cursor: 'pointer', '&:hover': { boxShadow: 4 } }}>
                  <CardContent>
                    <Box
                      component="img"
                      src={course.thumbnail}
                      alt={course.title}
                      sx={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 1, mb: 2 }}
                    />
                    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {course.title}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                      <Chip label={course.category} size="small" variant="outlined" />
                      <Chip label={course.level} size="small" />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        {course.studentsCount.toLocaleString()} estudiantes
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <span>⭐</span>
                        {course.rating}
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<VideoLibrary />}
                        onClick={() => navigate(`/admin/courses/${course.id}/content`)}
                        fullWidth
                      >
                        Contenido
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Edit />}
                        onClick={() =>
                          navigate(`/admin/courses/edit/${course.id}`)
                        }
                        fullWidth
                      >
                        Editar
                      </Button>
                      <IconButton
                        size="small"
                        color="error"
                        title="Eliminar curso"
                        onClick={() => openDeleteDialog(course)}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
            Mis Alumnos
          </Typography>

          {instructorStudents.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <People sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
              <Typography variant="h6" sx={{ mb: 2 }}>
                No tienes alumnos inscritos
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Los alumnos aparecerán aquí cuando se inscriban en tus cursos
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Alumno</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Cursos Inscritos</TableCell>
                    <TableCell>Progreso</TableCell>
                    <TableCell align="center">Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {instructorStudents.map((student) => (
                    <TableRow key={student.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar src={student.avatar} sx={{ width: 40, height: 40 }}>
                            {student.firstName.charAt(0)}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {student.firstName} {student.lastName}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>{getStudentEnrollments(student.id).length}</TableCell>
                      <TableCell sx={{ width: 200 }}>
                        {getStudentEnrollments(student.id).length > 0 ? (
                          <Box>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              {getStudentAverageProgress(student.id)}%
                            </Typography>
                            <LinearProgress
                              variant="determinate"
                              value={getStudentAverageProgress(student.id)}
                              sx={{ height: 8, borderRadius: 4 }}
                            />
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            Sin progreso
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" onClick={() => setSelectedStudent(student)} title="Ver Detalles">
                          <Visibility fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>
      </Paper>

      {/* Detalle del alumno */}
      <Dialog open={!!selectedStudent} onClose={() => setSelectedStudent(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Detalle del alumno</DialogTitle>
        <DialogContent dividers>
          {selectedStudent && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Avatar src={selectedStudent.avatar} sx={{ width: 56, height: 56 }}>
                  {selectedStudent.firstName.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                    {selectedStudent.firstName} {selectedStudent.lastName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedStudent.email}
                  </Typography>
                </Box>
              </Box>

              <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                Progreso por curso
              </Typography>
              {getStudentEnrollments(selectedStudent.id).length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Sin progreso registrado.
                </Typography>
              ) : (
                getStudentEnrollments(selectedStudent.id).map((inscripcion) => {
                  const course = allCourses.find((item) => item.id === inscripcion.cursoId);
                  return (
                    <Box key={inscripcion.id} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2">
                          {course?.title || `Curso ${inscripcion.cursoId}`}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {inscripcion.progreso}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={inscripcion.progreso}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  );
                })
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedStudent(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* Confirmación para eliminar un curso propio */}
      <Dialog
        open={!!deleteTarget}
        onClose={closeDeleteDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Eliminar curso</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            ¿Seguro que quieres eliminar <strong>{deleteTarget?.title}</strong>?
            Esta acción no se puede deshacer y el curso dejará de estar
            disponible para los estudiantes.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
            Solo puedes eliminar cursos creados por ti.
          </Typography>
          {deleteError && (
            <Alert severity="error" sx={{ mt: 2 }} onClose={() => setDeleteError('')}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog} disabled={deletingCourse}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmDeleteCourse}
            disabled={deletingCourse}
          >
            {deletingCourse ? 'Eliminando...' : 'Eliminar curso'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default InstructorDashboard;
