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
  Tabs,
  Tab,
  Avatar,
  Alert,
  Switch,
} from '@mui/material';
import { Add, Delete, Visibility, People, School, Book, TrendingUp, PersonAdd, VideoLibrary, Edit } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { userService } from '../services/userService';
import { inscripcionService } from '../services/inscripcionService';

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

const SuperAdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
  const [userTab, setUserTab] = useState(0);
  // Fuerza recalcular la lista de usuarios tras cambios guardados en localStorage.
  const [, setUsersRevision] = useState(0);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; type: 'course' | 'user'; id: string; name: string }>({
    open: false,
    type: 'course',
    id: '',
    name: '',
  });
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [roleDialog, setRoleDialog] = useState<{ open: boolean; type: 'instructor' | 'student'; id: string; name: string }>({
    open: false,
    type: 'instructor',
    id: '',
    name: '',
  });

  const courses = courseService.getAllCourses();
  const instructors = userService.getInstructors();
  const students = userService.getStudents();
  const activeInstructors = instructors.filter((i) => i.isActive);
  const activeStudents = students.filter((s) => s.isActive);
  const totalInscripciones = inscripcionService
    .getAll()
    .filter((inscripcion) => inscripcion.estado !== 'cancelada').length;

  const closeDeleteDialog = () => {
    if (deleting) return;
    setDeleteDialog({ open: false, type: 'course', id: '', name: '' });
    setDeleteError('');
  };

  const handleDelete = (type: 'course' | 'user', id: string, name: string) => {
    setDeleteError('');
    setDeleting(false);
    setDeleteDialog({ open: true, type, id, name });
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      if (deleteDialog.type === 'course') {
        await courseService.deleteCourse(deleteDialog.id);
      } else {
        await userService.deleteUser(deleteDialog.id);
      }
      setDeleteDialog({ open: false, type: 'course', id: '', name: '' });
      setUsersRevision((revision) => revision + 1);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'No se pudo eliminar. Inténtalo de nuevo.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleUserStatus = async (userId: string) => {
    await userService.toggleUserStatus(userId);
    setUsersRevision((revision) => revision + 1);
  };

  const handleAssignInstructorRole = (userId: string) => {
    const user = userService.getUserById(userId);
    if (user) {
      setRoleDialog({
        open: true,
        type: 'instructor',
        id: userId,
        name: `${user.firstName} ${user.lastName}`,
      });
    }
  };

  const handleAssignStudentRole = (userId: string) => {
    const user = userService.getUserById(userId);
    if (user) {
      setRoleDialog({
        open: true,
        type: 'student',
        id: userId,
        name: `${user.firstName} ${user.lastName}`,
      });
    }
  };

  const confirmRoleChange = async () => {
    if (roleDialog.type === 'instructor') {
      await userService.assignInstructorRole(roleDialog.id);
    } else {
      await userService.assignStudentRole(roleDialog.id);
    }
    setRoleDialog({ open: false, type: 'instructor', id: '', name: '' });
    setUsersRevision((revision) => revision + 1);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 6 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Panel de Super Administrador
        </Typography>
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
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/admin/courses/create')}
            sx={{ py: 1.5, px: 3 }}
          >
            Crear Nuevo Curso
          </Button>
        </Box>
      </Box>

      {/* Estadísticas generales */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Book sx={{ fontSize: 40, color: '#1e3a8a' }} />
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                  {courses.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Cursos Activos
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <School sx={{ fontSize: 40, color: '#3b82f6' }} />
              <Box>
                <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                  {activeInstructors.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Docentes Activos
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
                  {activeStudents.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Alumnos Activos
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
                  {totalInscripciones}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Inscripciones Totales
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Paper elevation={2}>
        <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
          <Tab label="Cursos" />
          <Tab label="Usuarios" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Gestión de Cursos
            </Typography>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => navigate('/admin/courses/create')}
            >
              Crear Curso
            </Button>
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Curso</TableCell>
                  <TableCell>Instructor</TableCell>
                  <TableCell>Categoría</TableCell>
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
                    <TableCell>${course.price}</TableCell>
                    <TableCell>{course.studentsCount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <span>⭐</span>
                        {course.rating}
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => navigate(`/course/${course.id}`)} title="Ver">
                        <Visibility fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => navigate(`/admin/courses/edit/${course.id}`)} title="Editar">
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => navigate(`/admin/courses/${course.id}/content`)} title="Gestionar Contenido">
                        <Book fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDelete('course', course.id, course.title)} title="Eliminar" color="error">
                        <Delete fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Gestión de Usuarios
            </Typography>
          </Box>

          <Tabs value={userTab} onChange={(_, newValue) => setUserTab(newValue)} sx={{ mb: 3 }}>
            <Tab label="Docentes" />
            <Tab label="Alumnos" />
          </Tabs>

          <TabPanel value={userTab} index={0}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Docente</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Cursos</TableCell>
                    <TableCell>Estudiantes</TableCell>
                    <TableCell>Rating</TableCell>
                    <TableCell>Estado</TableCell>
                    <TableCell align="center">Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {instructors.map((instructor) => (
                    <TableRow key={instructor.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar src={instructor.avatar} sx={{ width: 40, height: 40 }}>
                            {instructor.firstName.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {instructor.firstName} {instructor.lastName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {instructor.bio}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>{instructor.email}</TableCell>
                      <TableCell>{instructor.coursesCount}</TableCell>
                      <TableCell>{instructor.studentsCount?.toLocaleString()}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <span>⭐</span>
                          {instructor.rating}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={instructor.isActive}
                          onChange={() => handleToggleUserStatus(instructor.id)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={() => handleAssignStudentRole(instructor.id)}
                          title="Asignar como Alumno"
                          sx={{ color: '#00E5FF' }}
                        >
                          <School fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleDelete('user', instructor.id, `${instructor.firstName} ${instructor.lastName}`)} title="Eliminar" color="error">
                          <Delete fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>

          <TabPanel value={userTab} index={1}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Alumno</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Cursos Inscritos</TableCell>
                    <TableCell>Progreso Promedio</TableCell>
                    <TableCell>Estado</TableCell>
                    <TableCell align="center">Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {students.map((student) => (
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
                      <TableCell>{inscripcionService.getResumenPorUsuario(student.id).total}</TableCell>
                      <TableCell>
                        {`${inscripcionService.getResumenPorUsuario(student.id).promedio}%`}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={student.isActive}
                          onChange={() => handleToggleUserStatus(student.id)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={() => handleAssignInstructorRole(student.id)}
                          title="Asignar como Docente"
                          sx={{ color: '#00FF00' }}
                        >
                          <PersonAdd fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleDelete('user', student.id, `${student.firstName} ${student.lastName}`)} title="Eliminar" color="error">
                          <Delete fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </TabPanel>
        </TabPanel>
      </Paper>

      {/* Dialog de confirmación de eliminación */}
      <Dialog open={deleteDialog.open} onClose={closeDeleteDialog}>
        <DialogTitle>Confirmar Eliminación</DialogTitle>
        <DialogContent>
          ¿Estás seguro de que deseas eliminar {deleteDialog.type === 'course' ? 'el curso' : 'el usuario'} "{deleteDialog.name}"? Esta acción no se puede deshacer.
          {deleteDialog.type === 'course' && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              Como super administrador puedes eliminar cualquier curso.
            </Typography>
          )}
          {deleteError && (
            <Alert severity="error" sx={{ mt: 2 }} onClose={() => setDeleteError('')}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog} disabled={deleting}>Cancelar</Button>
          <Button onClick={confirmDelete} color="error" variant="contained" disabled={deleting}>
            {deleting ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de confirmación de cambio de rol */}
      <Dialog open={roleDialog.open} onClose={() => setRoleDialog({ open: false, type: 'instructor', id: '', name: '' })}>
        <DialogTitle>Confirmar Cambio de Rol</DialogTitle>
        <DialogContent>
          ¿Estás seguro de que deseas asignar el rol de {roleDialog.type === 'instructor' ? 'docente' : 'alumno'} a "{roleDialog.name}"?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialog({ open: false, type: 'instructor', id: '', name: '' })}>Cancelar</Button>
          <Button onClick={confirmRoleChange} variant="contained" sx={{ backgroundColor: '#00FF00', color: '#000000' }}>
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default SuperAdminDashboard;
