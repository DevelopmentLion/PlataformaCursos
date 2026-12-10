import React from 'react';
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  Avatar,
  Alert,
  Button,
  Chip,
  LinearProgress,
  Tab,
  Tabs,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Checkbox,
} from '@mui/material';
import { Person, School, Star, TrendingUp, Logout, Download, CheckCircle, KeyboardArrowDown, KeyboardArrowUp, Edit, PlayCircle, Casino, Check } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import CourseCard from '../components/CourseCard';
import LessonContent from '../components/LessonContent';
import CourseReview from '../components/CourseReview';
import { courseService } from '../services/courseService';
import { courseContentService } from '../services/courseContentService';
import { inscripcionService } from '../services/inscripcionService';
import { generateCertificatePdf } from '../services/certificateService';
import { Course } from '../types/course';
import { CursoContenido } from '../types/cursoContenido';
import { Inscripcion, InscripcionProgreso } from '../types/inscripcion';
import { CertificateRecord } from '../types/certificate';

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

/** Estilos de DiceBear disponibles en el selector de avatar. */
const DICEBEAR_STYLES = [
  { value: 'adventurer', label: 'Adventurer' },
  { value: 'avataaars', label: 'Avataaars' },
  { value: 'bottts', label: 'Bottts (robots)' },
  { value: 'fun-emoji', label: 'Fun Emoji' },
  { value: 'initials', label: 'Iniciales' },
  { value: 'lorelei', label: 'Lorelei' },
  { value: 'micah', label: 'Micah' },
  { value: 'miniavs', label: 'Miniavs' },
  { value: 'notionists', label: 'Notionists' },
  { value: 'personas', label: 'Personas' },
  { value: 'pixel-art', label: 'Pixel Art' },
  { value: 'thumbs', label: 'Thumbs' },
];

/** Construye la URL pública del avatar de DiceBear. */
const buildDicebearUrl = (style: string, seed: string): string => {
  const safeSeed = seed.trim() || 'EDUNOVA';
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(safeSeed)}`;
};

const randomSeed = (): string => Math.random().toString(36).slice(2, 10);

const redondearPorcentaje = (value: number): number =>
  Math.round(value * 100) / 100;

const Dashboard: React.FC = () => {
  const { user, logout, updateProfile } = useAuth();
  const { savedCourses } = useCart();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = React.useState(0);
  const [expandedCourse, setExpandedCourse] = React.useState<string | null>(null);
  const [expandedLessons, setExpandedLessons] = React.useState<Record<string, boolean>>({});
  const [courseContents, setCourseContents] = React.useState<Record<string, CursoContenido>>({});
  const [progressDetails, setProgressDetails] = React.useState<Record<string, InscripcionProgreso>>({});
  const [lessonSaving, setLessonSaving] = React.useState<string | null>(null);
  const [progressError, setProgressError] = React.useState('');
  const [certBlock, setCertBlock] = React.useState('');
  const [avatarDialog, setAvatarDialog] = React.useState(false);
  const [selectedAvatar, setSelectedAvatar] = React.useState(user?.avatar || '');
  const [avatarSaving, setAvatarSaving] = React.useState(false);
  const [avatarError, setAvatarError] = React.useState('');
  const [dicebearStyle, setDicebearStyle] = React.useState('adventurer');
  const [dicebearSeed, setDicebearSeed] = React.useState(
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || 'EDUNOVA',
  );
  const [certDialog, setCertDialog] = React.useState(false);
  const [certCourse, setCertCourse] = React.useState<{
    id: string;
    title: string;
    enrollmentId: string;
    duration: string;
    facilitator: string;
    modality: string;
    thematicContent: string[];
  } | null>(null);
  const [certFullName, setCertFullName] = React.useState('');
  const [certNameError, setCertNameError] = React.useState('');
  const [certResult, setCertResult] = React.useState<CertificateRecord | null>(null);
  const [unenrollCourse, setUnenrollCourse] = React.useState<Course | null>(null);
  const [unenrollSaving, setUnenrollSaving] = React.useState(false);
  const [unenrollError, setUnenrollError] = React.useState('');
  // Fuerza recalcular las inscripciones después de salir de un curso.
  const [, setEnrollmentRevision] = React.useState(0);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const userEnrollments = user ? inscripcionService.getByUsuario(user.id) : [];
  const enrolledCourses = userEnrollments.reduce<Array<{ enrollment: Inscripcion; course: Course }>>(
    (items, enrollment) => {
      const course = courseService.getCourseById(enrollment.cursoId);
      if (course) items.push({ enrollment, course });
      return items;
    },
    [],
  );
  const inProgressCourses = enrolledCourses.filter(
    ({ enrollment }) =>
      enrollment.estado !== 'completada' || enrollment.progreso < 100,
  );
  const completedCourses = enrolledCourses.filter(
    ({ enrollment }) =>
      enrollment.estado === 'completada' && enrollment.progreso >= 100,
  );
  const averageProgress =
    enrolledCourses.length > 0
      ? Math.round(
          enrolledCourses.reduce((sum, item) => sum + item.enrollment.progreso, 0) /
            enrolledCourses.length,
        )
      : 0;
  const userSavedCourses = courseService
    .getAllCourses()
    .filter((course) => savedCourses.includes(course.id));

  // Sincroniza el avatar mostrado cuando la sesión se restaura o actualiza.
  React.useEffect(() => {
    setSelectedAvatar(user?.avatar || '');
  }, [user?.avatar]);

  const openAvatarDialog = () => {
    setSelectedAvatar(user?.avatar || '');
    setDicebearSeed(
      `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email || 'EDUNOVA',
    );
    setAvatarError('');
    setAvatarDialog(true);
  };

  const handleAvatarSave = async (avatarUrl: string) => {
    const nextAvatar = avatarUrl.trim();
    if (!nextAvatar) {
      setAvatarError('Selecciona o genera un avatar primero.');
      return;
    }

    setAvatarSaving(true);
    setAvatarError('');
    try {
      const updated = await updateProfile({ avatar: nextAvatar });
      if (!updated) throw new Error('No se pudo guardar el avatar.');
      setSelectedAvatar(nextAvatar);
      setAvatarDialog(false);
    } catch (error) {
      setAvatarError(
        error instanceof Error ? error.message : 'No se pudo guardar el avatar.',
      );
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleDownloadCertificate = (enrollment: Inscripcion, course: Course) => {
    if (enrollment.estado !== 'completada' || enrollment.progreso < 100) {
      setCertBlock(
        'Completa el 100% del curso (todas las lecciones y tu reseña) para poder descargar tu constancia.',
      );
      return;
    }

    setCertBlock('');
    setCertCourse({
      id: course.id,
      title: course.title,
      enrollmentId: enrollment.id,
      duration: course.duration,
      facilitator: course.instructor,
      modality: course.modality || 'En línea',
      thematicContent: (course.sections || []).map((section) => section.title),
    });
    setCertFullName('');
    setCertNameError('');
    setCertDialog(true);
  };

  const openUnenrollDialog = (course: Course) => {
    setUnenrollError('');
    setUnenrollSaving(false);
    setUnenrollCourse(course);
  };

  const closeUnenrollDialog = () => {
    if (unenrollSaving) return;
    setUnenrollCourse(null);
    setUnenrollError('');
  };

  const handleConfirmUnenroll = async () => {
    if (!user || !unenrollCourse) return;

    setUnenrollSaving(true);
    setUnenrollError('');
    try {
      const ok = await inscripcionService.salirDelCurso(user.id, unenrollCourse.id);
      if (!ok) throw new Error('No se encontró tu inscripción en este curso.');
      setEnrollmentRevision((revision) => revision + 1);
      setUnenrollCourse(null);
    } catch (error) {
      setUnenrollError(
        error instanceof Error
          ? error.message
          : 'No se pudo salir del curso. Inténtalo de nuevo.',
      );
    } finally {
      setUnenrollSaving(false);
    }
  };

  const validateFullName = (name: string): string => {
    const trimmed = name.trim();
    if (!trimmed) return 'Ingresa el nombre completo del alumno.';
    if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' ]+$/.test(trimmed))
      return 'El nombre solo puede contener letras, espacios y apóstrofes.';
    const words = trimmed.split(/\s+/);
    if (words.length < 2) return 'Ingresa nombre y apellido (mínimo dos palabras).';
    if (words.some((w) => w.length < 2)) return 'Cada palabra debe tener al menos 2 letras.';
    return '';
  };

  const handleCertNameChange = (value: string) => {
    setCertFullName(value);
    if (certNameError) setCertNameError(validateFullName(value));
  };

  const handleCertConfirm = async () => {
    const error = validateFullName(certFullName);
    if (error) {
      setCertNameError(error);
      return;
    }

    const enrollment = certCourse
      ? inscripcionService
          .getAll()
          .find((item) => item.id === certCourse.enrollmentId)
      : undefined;
    if (
      !enrollment ||
      enrollment.estado !== 'completada' ||
      enrollment.progreso < 100
    ) {
      setCertNameError(
        'Completa el 100% del curso (lecciones y reseña) antes de generar tu constancia.',
      );
      return;
    }

    const fullName = certFullName.trim().replace(/\s+/g, ' ');

    // Genera y descarga la constancia en PDF (A4 horizontal) y guarda
    // el registro verificable con su folio para la consulta pública.
    try {
      const certificate = await generateCertificatePdf({
        fullName,
        courseTitle: certCourse?.title || '',
        courseId: certCourse?.id || '',
        studentEmail: user?.email,
        duration: certCourse?.duration,
        modality: certCourse?.modality,
        facilitator: certCourse?.facilitator,
        thematicContent: certCourse?.thematicContent,
        inscripcionId: certCourse?.enrollmentId,
        usuarioId: user?.id,
      });

      setCertDialog(false);
      setCertResult(certificate);
    } catch (certificateError) {
      setCertNameError(
        certificateError instanceof Error
          ? certificateError.message
          : 'No se pudo generar la constancia.',
      );
    }
  };

  const toggleLessonExpansion = (lessonId: string) => {
    setExpandedLessons((prev) => ({
      ...prev,
      [lessonId]: !prev[lessonId],
    }));
  };

  const toggleCourseExpansion = (courseId: string) => {
    const willExpand = expandedCourse !== courseId;
    setExpandedCourse(willExpand ? courseId : null);
    setProgressError('');
    if (!willExpand) return;

    if (!courseContents[courseId]) {
      courseContentService
        .getContenidoCurso(courseId)
        .then((data) =>
          setCourseContents((prev) => ({ ...prev, [courseId]: data })),
        )
        .catch(() => {
          // Si falla, se mantiene el contenido básico del curso.
        });
    }

    const enrollment = userEnrollments.find(
      (item) => item.cursoId === courseId,
    );
    if (enrollment) {
      inscripcionService
        .getProgresoDetalle(enrollment.id)
        .then((detail) => {
          if (detail) {
            setProgressDetails((prev) => ({ ...prev, [courseId]: detail }));
          }
        })
        .catch(() => {
          // Sin detalle, se muestran los porcentajes sin casillas de progreso.
        });
    }
  };

  const handleToggleLeccion = async (
    enrollment: Inscripcion,
    course: Course,
    leccionId: string,
    completado: boolean,
  ) => {
    setLessonSaving(leccionId);
    setProgressError('');
    try {
      const detail = await inscripcionService.marcarLeccion(
        enrollment.id,
        leccionId,
        completado,
      );
      if (detail) {
        setProgressDetails((prev) => ({ ...prev, [course.id]: detail }));
        setEnrollmentRevision((revision) => revision + 1);
      }
    } catch (error) {
      setProgressError(
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar el progreso de la lección.',
      );
    } finally {
      setLessonSaving(null);
    }
  };

  const refreshProgressAfterReview = async (
    enrollmentId: string,
    courseId: string,
  ) => {
    try {
      const detail = await inscripcionService.getProgresoDetalle(enrollmentId);
      if (detail) {
        setProgressDetails((prev) => ({ ...prev, [courseId]: detail }));
        setEnrollmentRevision((revision) => revision + 1);
      }
    } catch {
      setProgressError(
        'No se pudo actualizar el progreso después de guardar tu reseña.',
      );
    }
  };

  const getSeccionesCurso = (course: Course) => {
    const content = courseContents[course.id];

    if (content) {
      return content.secciones.map((seccion) => ({
        id: seccion.id,
        titulo: seccion.titulo,
        duracion: seccion.duracion,
        porcentaje: Number(seccion.porcentaje ?? 0),
        lecciones: seccion.lecciones.map((leccion) => ({
          id: leccion.id,
          titulo: leccion.titulo,
          duracion: leccion.contenido[0]?.duracion,
          porcentaje: Number(leccion.porcentaje ?? 0),
          esPreview: leccion.esPreview,
          contenido: leccion.contenido,
        })),
      }));
    }

    return (course.sections || []).map((seccion) => ({
      id: seccion.id,
      titulo: seccion.title,
      duracion: seccion.duration,
      porcentaje: Number(seccion.porcentaje ?? 0),
      lecciones: Array.from({ length: seccion.lessonsCount }).map((_, index) => ({
        id: `${seccion.id}-${index}`,
        titulo: `${seccion.title} - Tema ${index + 1}`,
        duracion: seccion.duration,
        porcentaje: 0,
        esPreview: false,
        contenido: [],
      })),
    }));
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      {/* Header del perfil */}
      <Paper elevation={2} sx={{ p: 4, mb: 4, backgroundColor: '#1A1A1A', border: '1px solid #333' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, flexDirection: { xs: 'column', md: 'row' } }}>
          <Box sx={{ position: 'relative' }}>
            <Avatar
              src={selectedAvatar}
              sx={{ width: 100, height: 100, bgcolor: '#00FF00', border: '2px solid #00FF00' }}
            >
              {user?.firstName.charAt(0)}{user?.lastName.charAt(0)}
            </Avatar>
            <IconButton
              onClick={openAvatarDialog}
              sx={{
                position: 'absolute',
                bottom: -5,
                right: -5,
                backgroundColor: '#00FF00',
                color: '#000000',
                '&:hover': { backgroundColor: '#00CC00' },
              }}
            >
              <Edit fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ flex: 1, textAlign: { xs: 'center', md: 'left' } }}>
            <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1, color: '#FFFFFF' }}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
              {user?.email}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: { xs: 'center', md: 'flex-start' } }}>
              <Chip icon={<School />} label={`${inProgressCourses.length} Cursos en progreso`} size="small" sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold' }} />
              <Chip icon={<Star />} label={`${completedCourses.length} Cursos completados`} size="small" sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }} />
            </Box>
          </Box>
          <Button
            variant="outlined"
            startIcon={<Logout />}
            onClick={handleLogout}
            sx={{ borderColor: '#00FF00', color: '#00FF00', '&:hover': { backgroundColor: '#00FF00', color: '#000000' } }}
          >
            Cerrar sesión
          </Button>
        </Box>
      </Paper>

      {/* Estadísticas */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
        gap: 3,
        mb: 4 
      }}>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <School sx={{ fontSize: 40, color: '#1e3a8a' }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                  {enrolledCourses.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Cursos inscritos
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <TrendingUp sx={{ fontSize: 40, color: '#1e3a8a' }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                  {averageProgress}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Progreso promedio
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Person sx={{ fontSize: 40, color: '#1e3a8a' }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                  24h
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Tiempo de aprendizaje
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Tabs de cursos */}
      <Paper>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="En progreso" />
          <Tab label="Completados" />
          <Tab label="Guardados" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          {inProgressCourses.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <PlayCircle sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
              <Typography variant="h6" sx={{ mb: 2 }}>
                No tienes cursos en progreso
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Inscríbete en un curso para comenzar a aprender
              </Typography>
              <Button variant="contained" onClick={() => navigate('/')}>
                Explorar cursos
              </Button>
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr' }, gap: 3 }}>
              {inProgressCourses.map(({ enrollment, course }) => (
                <Card key={course.id} elevation={2} sx={{ backgroundColor: '#1A1A1A', border: '1px solid #333' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
                      <Box
                        component="img"
                        src={course.thumbnail}
                        alt={course.title}
                        sx={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 1 }}
                      />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1, color: '#FFFFFF' }}>
                          {course.title}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                          <Chip label="En progreso" size="small" sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold' }} />
                        </Box>
                      </Box>
                      <IconButton onClick={() => toggleCourseExpansion(course.id)}>
                        {expandedCourse === course.id ? <KeyboardArrowUp sx={{ color: '#00FF00' }} /> : <KeyboardArrowDown sx={{ color: '#00FF00' }} />}
                      </IconButton>
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ color: '#B0B0B0' }}>Progreso</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#00FF00' }}>
                          {enrollment.progreso}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={enrollment.progreso}
                        sx={{ height: 8, borderRadius: 4, backgroundColor: '#333', '& .MuiLinearProgress-bar': { backgroundColor: '#00FF00' } }}
                      />
                      {enrollment.progreso < 100 && (
                        <Typography variant="caption" sx={{ color: '#B0B0B0', display: 'block', mt: 1 }}>
                          Completa todas las lecciones y deja tu reseña para llegar al 100% y habilitar tu constancia.
                        </Typography>
                      )}
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <CourseReview
                        usuarioId={user?.id ?? enrollment.usuarioId}
                        cursoId={course.id}
                        required
                        dark
                        onSaved={() =>
                          refreshProgressAfterReview(enrollment.id, course.id)
                        }
                      />
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Button
                        size="small"
                        color="error"
                        startIcon={<Logout />}
                        onClick={() => openUnenrollDialog(course)}
                      >
                        Salir del curso
                      </Button>
                    </Box>

                    {expandedCourse === course.id && (
                      <Box sx={{ mt: 3 }}>
                        <Divider sx={{ mb: 3, borderColor: '#333' }} />
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 2,
                            flexWrap: 'wrap',
                            mb: 2,
                          }}
                        >
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#00FF00' }}>
                            Contenido del Curso
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#B0B0B0' }}>
                            Marca cada lección al completarla. Tu avance se calcula con los porcentajes.
                          </Typography>
                        </Box>
                        {progressError && (
                          <Alert
                            severity="error"
                            sx={{ mb: 2 }}
                            onClose={() => setProgressError('')}
                          >
                            {progressError}
                          </Alert>
                        )}
                        <List>
                          {getSeccionesCurso(course).map((section, sectionIndex, sections) => (
                            <Box key={section.id}>
                              <Box
                                sx={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 1,
                                  flexWrap: 'wrap',
                                  mb: 1,
                                }}
                              >
                                <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#00E5FF' }}>
                                  Sección {sectionIndex + 1}: {section.titulo}
                                </Typography>
                                <Chip
                                  label={`${section.porcentaje}% del curso`}
                                  size="small"
                                  sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }}
                                />
                              </Box>
                              {section.lecciones.map((lesson, lessonIndex) => {
                                const detalle = progressDetails[course.id]?.lecciones.find(
                                  (item) => item.leccionId === lesson.id,
                                );
                                const completado = detalle?.completado ?? false;
                                const pesoCurso =
                                  detalle?.porcentajeCurso ??
                                  redondearPorcentaje(
                                    (section.porcentaje * lesson.porcentaje) / 100,
                                  );

                                return (
                                  <React.Fragment key={lesson.id}>
                                    <ListItem sx={{ pl: 2, py: 0.5 }}>
                                      <ListItemIcon sx={{ minWidth: 40 }}>
                                        <Checkbox
                                          checked={completado}
                                          disabled={!detalle || lessonSaving === lesson.id}
                                          onChange={(event) =>
                                            handleToggleLeccion(
                                              enrollment,
                                              course,
                                              lesson.id,
                                              event.target.checked,
                                            )
                                          }
                                          sx={{
                                            color: '#00FF00',
                                            '&.Mui-checked': { color: '#00FF00' },
                                            '&.Mui-disabled': { color: '#555' },
                                          }}
                                        />
                                      </ListItemIcon>
                                      <ListItemText
                                        primary={`Lección ${lessonIndex + 1}: ${lesson.titulo}`}
                                        secondary={`${lesson.porcentaje}% de la sección · ${pesoCurso}% del curso${lesson.contenido.length > 0 ? ` · ${lesson.contenido.length} recurso${lesson.contenido.length === 1 ? '' : 's'}` : ''}${completado ? ' · Completada' : ''}`}
                                        sx={{
                                          '& .MuiListItemText-primary': {
                                            color: completado ? '#B0B0B0' : '#FFFFFF',
                                          },
                                          '& .MuiListItemText-secondary': { color: '#B0B0B0' },
                                        }}
                                      />
                                      {lesson.contenido.length > 0 && (
                                        <IconButton
                                          size="small"
                                          onClick={() => toggleLessonExpansion(lesson.id)}
                                          title={expandedLessons[lesson.id] ? 'Ocultar recursos' : 'Ver recursos'}
                                          sx={{ color: '#00E5FF' }}
                                        >
                                          {expandedLessons[lesson.id] ? (
                                            <KeyboardArrowUp fontSize="small" />
                                          ) : (
                                            <KeyboardArrowDown fontSize="small" />
                                          )}
                                        </IconButton>
                                      )}
                                    </ListItem>
                                    {expandedLessons[lesson.id] && (
                                      <Box sx={{ pl: { xs: 2, md: 7 }, pr: 2, pb: 2 }}>
                                        <LessonContent contenido={lesson.contenido} />
                                      </Box>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                              {section.lecciones.length === 0 && (
                                <Typography variant="body2" sx={{ color: '#B0B0B0', pl: 2, mb: 1 }}>
                                  Esta sección no tiene lecciones todavía.
                                </Typography>
                              )}
                              {sectionIndex < sections.length - 1 && <Divider sx={{ my: 2, borderColor: '#333' }} />}
                            </Box>
                          ))}
                        </List>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {certBlock && (
            <Alert
              severity="warning"
              sx={{ mb: 3 }}
              onClose={() => setCertBlock('')}
            >
              {certBlock}
            </Alert>
          )}
          {completedCourses.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <CheckCircle sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
              <Typography variant="h6" sx={{ mb: 2 }}>
                Aún no has completado ningún curso
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Cuando termines un curso podrás descargar tu constancia aquí
              </Typography>
            </Box>
          ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr' }, gap: 3 }}>
            {completedCourses.map(({ course, enrollment }) => (
              <Card key={course.id} elevation={2}>
                <CardContent>
                  <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
                    <Box
                      component="img"
                      src={course.thumbnail}
                      alt={course.title}
                      sx={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 1 }}
                    />
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                        {course.title}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                        <Chip label="Completado" color="success" size="small" icon={<CheckCircle />} />
                        <Chip label="100%" size="small" />
                      </Box>
                      <Button
                        variant="contained"
                        startIcon={<Download />}
                        onClick={() => handleDownloadCertificate(enrollment, course)}
                        size="small"
                      >
                        Descargar Constancia
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        startIcon={<Logout />}
                        sx={{ ml: 1 }}
                        onClick={() => openUnenrollDialog(course)}
                      >
                        Salir del curso
                      </Button>
                    </Box>
                    <IconButton onClick={() => toggleCourseExpansion(course.id)}>
                      {expandedCourse === course.id ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                    </IconButton>
                  </Box>

                  <Box sx={{ mb: 2 }}>
                    <CourseReview
                      usuarioId={user?.id ?? enrollment.usuarioId}
                      cursoId={course.id}
                      onSaved={() =>
                        refreshProgressAfterReview(enrollment.id, course.id)
                      }
                    />
                  </Box>

                  {expandedCourse === course.id && (
                    <Box sx={{ mt: 3 }}>
                      <Divider sx={{ mb: 3 }} />
                      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                        Temas Completados
                      </Typography>
                      <List>
                        {getSeccionesCurso(course).map((section, sectionIndex, sections) => (
                          <Box key={section.id}>
                            <Box
                              sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 1,
                                flexWrap: 'wrap',
                                mb: 1,
                              }}
                            >
                              <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#1e3a8a' }}>
                                Sección {sectionIndex + 1}: {section.titulo}
                              </Typography>
                              <Chip label={`${section.porcentaje}% del curso`} size="small" />
                            </Box>
                            {section.lecciones.map((lesson, lessonIndex) => {
                              const pesoCurso = redondearPorcentaje(
                                (section.porcentaje * lesson.porcentaje) / 100,
                              );

                              return (
                                <React.Fragment key={lesson.id}>
                                  <ListItem sx={{ pl: 4 }}>
                                    <ListItemIcon sx={{ minWidth: 32 }}>
                                      <CheckCircle sx={{ color: '#10b981', fontSize: 20 }} />
                                    </ListItemIcon>
                                    <ListItemText
                                      primary={`Lección ${lessonIndex + 1}: ${lesson.titulo}`}
                                      secondary={`Completado · ${lesson.porcentaje}% de la sección · ${pesoCurso}% del curso`}
                                    />
                                    {lesson.contenido.length > 0 && (
                                      <IconButton
                                        size="small"
                                        onClick={() => toggleLessonExpansion(lesson.id)}
                                        title={expandedLessons[lesson.id] ? 'Ocultar recursos' : 'Ver recursos'}
                                      >
                                        {expandedLessons[lesson.id] ? (
                                          <KeyboardArrowUp fontSize="small" />
                                        ) : (
                                          <KeyboardArrowDown fontSize="small" />
                                        )}
                                      </IconButton>
                                    )}
                                  </ListItem>
                                  {expandedLessons[lesson.id] && (
                                    <Box sx={{ pl: 8, pr: 2, pb: 2 }}>
                                      <LessonContent contenido={lesson.contenido} />
                                    </Box>
                                  )}
                                </React.Fragment>
                              );
                            })}
                            {sectionIndex < sections.length - 1 && <Divider sx={{ my: 2 }} />}
                          </Box>
                        ))}
                      </List>
                    </Box>
                  )}
                </CardContent>
              </Card>
            ))}
          </Box>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          {userSavedCourses.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Star sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
              <Typography variant="h6" sx={{ mb: 2 }}>
                No tienes cursos guardados
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Marca cursos con la estrella para guardarlos aquí
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
              {userSavedCourses.map((course) => (
                <CourseCard course={course} key={course.id} />
              ))}
            </Box>
          )}
        </TabPanel>
      </Paper>

      {/* Dialog para solicitar nombre completo y generar constancia */}
      <Dialog open={certDialog} onClose={() => setCertDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Descargar Constancia</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Curso: <strong>{certCourse?.title}</strong>
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Nombre completo"
            placeholder="Ej. María Fernanda López García"
            value={certFullName}
            onChange={(e) => handleCertNameChange(e.target.value)}
            error={!!certNameError}
            helperText={certNameError || 'Escribe tu nombre y apellido como aparecerá en la constancia.'}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCertDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCertConfirm} disabled={!certFullName.trim()}>
            Generar Constancia
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirmación con el folio registrado para consulta pública */}
      <Dialog open={!!certResult} onClose={() => setCertResult(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Constancia generada</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            La constancia se descargó correctamente y quedó registrada para su
            verificación pública.
          </Typography>
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              backgroundColor: 'rgba(0, 255, 0, 0.08)',
              border: '1px solid rgba(0, 255, 0, 0.3)',
              textAlign: 'center',
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Folio de verificación
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#00FF00', wordBreak: 'break-all' }}>
              {certResult?.folio}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCertResult(null)}>Cerrar</Button>
          <Button
            variant="contained"
            onClick={() => {
              const folio = certResult?.folio;
              setCertResult(null);
              if (folio) navigate(`/verificar-certificado?folio=${encodeURIComponent(folio)}`);
            }}
          >
            Consultar constancia
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para salir de un curso */}
      <Dialog
        open={!!unenrollCourse}
        onClose={closeUnenrollDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Salir del curso</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            ¿Seguro que quieres salir de{' '}
            <strong>{unenrollCourse?.title}</strong>? El curso dejará de
            aparecer en tu panel y tu progreso ya no se mostrará.
          </Typography>
          {unenrollError && (
            <Alert severity="error" sx={{ mt: 2 }} onClose={() => setUnenrollError('')}>
              {unenrollError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeUnenrollDialog} disabled={unenrollSaving}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmUnenroll}
            disabled={unenrollSaving}
          >
            {unenrollSaving ? 'Saliendo...' : 'Sí, salir del curso'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para cambiar avatar */}
      <Dialog open={avatarDialog} onClose={() => !avatarSaving && setAvatarDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ color: '#FFFFFF', backgroundColor: '#1A1A1A' }}>
          Cambiar avatar
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#1A1A1A' }}>
          <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', mt: 1, mb: 3, flexWrap: 'wrap' }}>
            <Avatar
              src={selectedAvatar}
              sx={{ width: 88, height: 88, border: '2px solid #00FF00', bgcolor: '#222' }}
            >
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 220 }}>
              <Typography variant="body2" sx={{ color: '#B0B0B0', mb: 1 }}>
                Vista previa del avatar seleccionado.
              </Typography>
              <TextField
                fullWidth
                size="small"
                label="URL de imagen (opcional)"
                value={selectedAvatar.startsWith('data:') ? '' : selectedAvatar}
                onChange={(e) => setSelectedAvatar(e.target.value)}
                placeholder="https://ejemplo.com/mi-foto.jpg"
                helperText={selectedAvatar.startsWith('data:') ? 'Avatar actual cargado como imagen.' : 'Puedes pegar una URL o generar uno con DiceBear.'}
              />
            </Box>
          </Box>

          <Divider sx={{ mb: 3, borderColor: '#333' }} />

          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#00FF00', mb: 0.5 }}>
            Genera un avatar con DiceBear
          </Typography>
          <Typography variant="body2" sx={{ color: '#B0B0B0', mb: 2 }}>
            Elige un estilo y una semilla; se guardará como URL ligera en tu perfil.
          </Typography>

          <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
            <Avatar
              src={buildDicebearUrl(dicebearStyle, dicebearSeed)}
              sx={{ width: 96, height: 96, backgroundColor: '#222', border: '2px solid #00E5FF' }}
            />
            <Box sx={{ flex: 1, minWidth: 240 }}>
              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel id="student-dicebear-style-label">Estilo</InputLabel>
                <Select
                  labelId="student-dicebear-style-label"
                  label="Estilo"
                  value={dicebearStyle}
                  onChange={(e) => setDicebearStyle(e.target.value)}
                >
                  {DICEBEAR_STYLES.map((style) => (
                    <MenuItem key={style.value} value={style.value}>
                      {style.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <TextField
                  size="small"
                  label="Semilla"
                  value={dicebearSeed}
                  onChange={(e) => setDicebearSeed(e.target.value)}
                  placeholder="Ej: EDUNOVA"
                  sx={{ flex: 1, minWidth: 160 }}
                />
                <Button
                  variant="outlined"
                  startIcon={<Casino />}
                  onClick={() => setDicebearSeed(randomSeed())}
                  sx={{ borderColor: '#555', color: '#FFFFFF' }}
                >
                  Aleatorio
                </Button>
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={<Check />}
              onClick={() => setSelectedAvatar(buildDicebearUrl(dicebearStyle, dicebearSeed))}
              sx={{ borderColor: '#00E5FF', color: '#00E5FF' }}
            >
              Usar este avatar
            </Button>
            {selectedAvatar === buildDicebearUrl(dicebearStyle, dicebearSeed) && (
              <Chip
                label="Avatar DiceBear seleccionado"
                size="small"
                sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }}
              />
            )}
          </Box>

          {avatarError && (
            <Typography variant="body2" sx={{ color: '#ff6b6b', mt: 2 }}>
              {avatarError}
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#1A1A1A', px: 3, pb: 2 }}>
          <Button onClick={() => setAvatarDialog(false)} disabled={avatarSaving} sx={{ color: '#FFFFFF' }}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={() => handleAvatarSave(selectedAvatar)}
            disabled={avatarSaving || !selectedAvatar.trim()}
            sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold', '&:hover': { backgroundColor: '#00CC00' } }}
          >
            {avatarSaving ? <CircularProgress size={20} sx={{ color: '#000000' }} /> : 'Guardar avatar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Dashboard;
