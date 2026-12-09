import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  Divider,
  Chip,
  IconButton,
  Alert,
  LinearProgress,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Checkbox,
} from '@mui/material';
import { Star, PlayCircle, AccessTime, School, Update, StarBorder, CheckCircle, KeyboardArrowDown, KeyboardArrowUp } from '@mui/icons-material';
import { Course } from '../types/course';
import { courseService } from '../services/courseService';
import LessonContent from '../components/LessonContent';
import { courseContentService } from '../services/courseContentService';
import { CursoContenido } from '../types/cursoContenido';
import { inscripcionService } from '../services/inscripcionService';
import { InscripcionProgreso } from '../types/inscripcion';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/authRoutes';

const redondearPorcentaje = (value: number): number =>
  Math.round(value * 100) / 100;

const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, cart, toggleSaveCourse, isCourseSaved } = useCart();
  const [course, setCourse] = useState<Course | undefined>(() =>
    id ? courseService.getCourseById(id) : undefined,
  );
  const [courseLoading, setCourseLoading] = useState(
    () => Boolean(id) && !courseService.getCourseById(id || ''),
  );
  const [contenido, setContenido] = useState<CursoContenido | null>(null);
  const [unenrollDialog, setUnenrollDialog] = useState(false);
  const [unenrolling, setUnenrolling] = useState(false);
  const [unenrollError, setUnenrollError] = useState('');
  const [enrollError, setEnrollError] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  // Fuerza recalcular la inscripción después de salir del curso.
  const [, setEnrollmentRevision] = useState(0);
  const [progresoDetalle, setProgresoDetalle] = useState<InscripcionProgreso | null>(null);
  const [lessonSaving, setLessonSaving] = useState<string | null>(null);
  const [progressError, setProgressError] = useState('');
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  // Si el curso no está en la caché (enlace directo o bootstrap lento), se
  // consulta al backend antes de mostrar "Curso no encontrado".
  useEffect(() => {
    if (!id) {
      setCourse(undefined);
      setCourseLoading(false);
      return;
    }

    const cached = courseService.getCourseById(id);
    if (cached) {
      setCourse(cached);
      setCourseLoading(false);
      return;
    }

    let cancelled = false;
    setCourseLoading(true);
    courseService
      .fetchCourseById(id)
      .then((data) => {
        if (!cancelled) setCourse(data ?? undefined);
      })
      .finally(() => {
        if (!cancelled) setCourseLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!id) {
      setContenido(null);
      return;
    }

    let cancelled = false;
    setContenido(null);
    courseContentService
      .getContenidoCurso(id)
      .then((data) => {
        if (!cancelled) setContenido(data);
      })
      .catch(() => {
        if (!cancelled) setContenido(null);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const saved = course ? isCourseSaved(course.id) : false;
  const inscripcion =
    user && course ? inscripcionService.getByUsuarioYCurso(user.id, course.id) : undefined;
  const estaInscrito = !!inscripcion && inscripcion.estado !== 'cancelada';

  useEffect(() => {
    const inscripcionId = inscripcion?.id;
    if (!inscripcionId) {
      setProgresoDetalle(null);
      return;
    }

    let cancelled = false;
    inscripcionService
      .getProgresoDetalle(inscripcionId)
      .then((detail) => {
        if (!cancelled) setProgresoDetalle(detail);
      })
      .catch(() => {
        if (!cancelled) setProgresoDetalle(null);
      });

    return () => {
      cancelled = true;
    };
  }, [inscripcion?.id]);

  const progresoActual =
    progresoDetalle?.inscripcion.progreso ?? inscripcion?.progreso ?? 0;
  const estadoActual =
    progresoDetalle?.inscripcion.estado ?? inscripcion?.estado;
  const cursoCompletado = estadoActual === 'completada' && progresoActual === 100;

  const handleAddToCart = () => {
    if (course) {
      addToCart({ ...course, quantity: 1 });
    }
  };

  const handleEnroll = async () => {
    if (!course) return;

    if (!user) {
      navigate('/login', { state: { from: { pathname: `/course/${course.id}` } } });
      return;
    }

    // Los cursos de pago nunca se inscriben directamente: pasan por el
    // carrito y Mercado Pago. El acceso se otorga solo con el webhook.
    if (Number(course.price) > 0) {
      if (!cart.some((item) => item.id === course.id)) {
        addToCart({ ...course, quantity: 1 });
      }
      navigate('/cart');
      return;
    }

    setEnrolling(true);
    setEnrollError('');
    try {
      if (!inscripcionService.estaInscrito(user.id, course.id)) {
        await inscripcionService.inscribir(user.id, course.id);
      }
      navigate(getDashboardPath(user.role));
    } catch (error) {
      setEnrollError(
        error instanceof Error
          ? error.message
          : 'No se pudo completar la inscripción. Inténtalo de nuevo.',
      );
    } finally {
      setEnrolling(false);
    }
  };

  const handleUnenroll = async () => {
    if (!course || !user) return;

    setUnenrolling(true);
    setUnenrollError('');
    try {
      const ok = await inscripcionService.salirDelCurso(user.id, course.id);
      if (!ok) throw new Error('No se encontró tu inscripción en este curso.');
      setEnrollmentRevision((revision) => revision + 1);
      setUnenrollDialog(false);
    } catch (error) {
      setUnenrollError(
        error instanceof Error
          ? error.message
          : 'No se pudo salir del curso. Inténtalo de nuevo.',
      );
    } finally {
      setUnenrolling(false);
    }
  };

  const handleToggleSave = () => {
    if (course) {
      toggleSaveCourse(course.id);
    }
  };

  const handleToggleLeccion = async (
    leccionId: string,
    completado: boolean,
  ) => {
    if (!inscripcion) return;

    setLessonSaving(leccionId);
    setProgressError('');
    try {
      const detail = await inscripcionService.marcarLeccion(
        inscripcion.id,
        leccionId,
        completado,
      );
      if (detail) {
        setProgresoDetalle(detail);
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

  if (courseLoading && !course) {
    return (
      <Container maxWidth="lg" sx={{ py: 8, textAlign: 'center' }}>
        <CircularProgress sx={{ mb: 2 }} />
        <Typography variant="body2" color="text.secondary">
          Cargando curso...
        </Typography>
      </Container>
    );
  }

  if (!course) {
    return (
      <Container maxWidth="lg" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Curso no encontrado
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          El enlace no incluye un curso válido o el curso ya no está disponible.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/search')}>
          Ver cursos
        </Button>
      </Container>
    );
  }

  const objetivos = contenido
    ? contenido.objetivos.map((objetivo) => objetivo.descripcion)
    : course.learningObjectives || [];

  const seccionesCurso = contenido
    ? contenido.secciones.map((seccion) => ({
        id: seccion.id,
        titulo: seccion.titulo,
        leccionesCount: seccion.lecciones.length,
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
      }))
    : (course.sections || []).map((seccion) => ({
        id: seccion.id,
        titulo: seccion.title,
        leccionesCount: seccion.lessonsCount,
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

  return (
    <Box>
      <Box sx={{ backgroundColor: '#0D0D0D', color: 'white', py: 6, borderBottom: '2px solid #00E5FF' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', gap: 4, flexDirection: { xs: 'column', md: 'row' } }}>
            <Box sx={{ flex: 2 }}>
              <Typography variant="caption" sx={{ color: '#00E5FF', mb: 1 }}>
                Curso de {course.category}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
                {course.title}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <IconButton onClick={handleToggleSave} sx={{ p: 0.5 }}>
                  {saved ? <Star sx={{ color: '#FFD166', fontSize: 28 }} /> : <StarBorder sx={{ color: '#64748b', fontSize: 28 }} />}
                </IconButton>
                <Typography variant="body2" color="text.secondary">
                  {saved ? 'Guardado' : 'Guardar curso'}
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {course.description}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Star sx={{ fontSize: 20, color: '#f59e0b' }} />
                  <Typography sx={{ ml: 0.5, fontWeight: 'bold' }}>
                    {course.rating.toFixed(1)}
                  </Typography>
                </Box>
                <Typography variant="body2">
                  ({course.reviewsCount.toLocaleString()} calificaciones)
                </Typography>
                <Typography variant="body2">{course.studentsCount.toLocaleString()} estudiantes</Typography>
              </Box>
              <Typography variant="body2">Creado por {course.instructor}</Typography>
              <Typography variant="body2">
                Última actualización: {course.lastUpdated}
              </Typography>
              <Typography variant="body2">Idioma: {course.language}</Typography>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Card sx={{ position: 'sticky', top: 20 }}>
                <Box
                  component="img"
                  src={course.thumbnail}
                  alt={course.title}
                  sx={{ width: '100%', height: 200, objectFit: 'cover' }}
                />
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, mb: 2 }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                      ${course.price}
                    </Typography>
                    <Typography variant="body1" sx={{ textDecoration: 'line-through', color: 'text.secondary' }}>
                      ${(course.price * 1.5).toFixed(2)}
                    </Typography>
                  </Box>
                  {estaInscrito && inscripcion ? (
                    <Box sx={{ mb: 2 }}>
                      <Alert severity="success" icon={<CheckCircle />} sx={{ mb: 2 }}>
                        Ya estás inscrito en este curso
                      </Alert>
                      {cursoCompletado && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                          Completaste el 100% del curso. Descarga tu constancia
                          desde “Mis cursos”.
                        </Alert>
                      )}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">Tu progreso</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {progresoActual}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={progresoActual}
                        sx={{ height: 8, borderRadius: 4, mb: 2 }}
                      />
                      <Button
                        variant="contained"
                        fullWidth
                        size="large"
                        sx={{ backgroundColor: '#1e3a8a', py: 1.5 }}
                        onClick={() => navigate(getDashboardPath(user?.role))}
                      >
                        Ir a mis cursos
                      </Button>
                      <Button
                        variant="outlined"
                        color="error"
                        fullWidth
                        size="large"
                        sx={{ mt: 1 }}
                        onClick={() => {
                          setUnenrollError('');
                          setUnenrollDialog(true);
                        }}
                      >
                        Salir del curso
                      </Button>
                    </Box>
                  ) : (
                    <>
                      {enrollError && (
                        <Alert
                          severity="error"
                          sx={{ mb: 2 }}
                          onClose={() => setEnrollError('')}
                        >
                          {enrollError}
                        </Alert>
                      )}
                      <Button
                        variant="contained"
                        fullWidth
                        size="large"
                        sx={{ backgroundColor: '#1e3a8a', mb: 2, py: 1.5 }}
                        onClick={handleEnroll}
                        disabled={enrolling}
                      >
                        {enrolling ? 'Procesando...' : 'Inscribirme ahora'}
                      </Button>
                      <Button variant="outlined" fullWidth size="large" sx={{ mb: 2 }} onClick={handleAddToCart}>
                        Añadir al carrito
                      </Button>
                      {Number(course.price) > 0 && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block', textAlign: 'center', mb: 2 }}
                        >
                          Completa el pago en el carrito con Mercado Pago.
                        </Typography>
                      )}
                    </>
                  )}
                  <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary' }}>
                    Garantía de devolución de 30 días
                  </Typography>
                </CardContent>
              </Card>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box sx={{ display: 'flex', gap: 4, flexDirection: { xs: 'column', md: 'row' } }}>
          <Box sx={{ flex: 2 }}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3 }}>
              Lo que aprenderás
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 6, flexDirection: { xs: 'column', md: 'row' } }}>
              <Box sx={{ flex: 1 }}>
                <List dense>
                  {objetivos.slice(0, 4).map((objective, index) => (
                    <ListItem key={index}>
                      <ListItemText primary={objective} />
                    </ListItem>
                  ))}
                </List>
              </Box>
              <Box sx={{ flex: 1 }}>
                <List dense>
                  {objetivos.slice(4).map((objective, index) => (
                    <ListItem key={index + 4}>
                      <ListItemText primary={objective} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            </Box>

            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3 }}>
              Contenido del curso
            </Typography>
            <Card sx={{ mb: 6 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                    {course.lecturesCount} clases
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                    {course.duration}
                  </Typography>
                </Box>
                <Divider />
                {progressError && (
                  <Alert
                    severity="error"
                    sx={{ mt: 2 }}
                    onClose={() => setProgressError('')}
                  >
                    {progressError}
                  </Alert>
                )}
                {estaInscrito && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Marca cada lección al completarla. Tu progreso se calcula con
                    los porcentajes de cada sección y lección.
                  </Typography>
                )}
                {seccionesCurso.map((section) => (
                  <Box key={section.id}>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 2,
                        flexWrap: 'wrap',
                        py: 2,
                        '&:hover': { backgroundColor: '#f5f5f5' },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <PlayCircle />
                        <Typography variant="body1">
                          {section.titulo}
                        </Typography>
                        <Chip
                          size="small"
                          label={`${section.porcentaje}% del curso`}
                        />
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {section.leccionesCount} lecciones
                        {section.duracion ? ` • ${section.duracion}` : ''}
                      </Typography>
                    </Box>
                    {section.lecciones.length > 0 && (
                      <Box sx={{ pl: { xs: 2, md: 6 }, pb: 1 }}>
                        {section.lecciones.map((lesson) => {
                          const detalle = progresoDetalle?.lecciones.find(
                            (item) => item.leccionId === lesson.id,
                          );
                          const completado = detalle?.completado ?? false;
                          const pesoCurso =
                            detalle?.porcentajeCurso ??
                            redondearPorcentaje(
                              (section.porcentaje * lesson.porcentaje) / 100,
                            );
                          const puedeVerContenido = estaInscrito || lesson.esPreview;

                          return (
                            <Box key={lesson.id}>
                              <Box
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 1,
                                  flexWrap: 'wrap',
                                  py: 0.5,
                                }}
                              >
                                {estaInscrito ? (
                                  <Checkbox
                                    size="small"
                                    checked={completado}
                                    disabled={
                                      !detalle || lessonSaving === lesson.id
                                    }
                                    onChange={(event) =>
                                      handleToggleLeccion(
                                        lesson.id,
                                        event.target.checked,
                                      )
                                    }
                                  />
                                ) : (
                                  <PlayCircle
                                    sx={{ fontSize: 16, color: 'text.secondary' }}
                                  />
                                )}
                                <Typography
                                  variant="body2"
                                  sx={{
                                    flex: 1,
                                    minWidth: 160,
                                    textDecoration: completado
                                      ? 'line-through'
                                      : 'none',
                                  }}
                                >
                                  {lesson.titulo}
                                </Typography>
                                {lesson.esPreview && !estaInscrito && (
                                  <Chip
                                    size="small"
                                    color="info"
                                    label="Vista previa"
                                  />
                                )}
                                <Chip
                                  size="small"
                                  variant="outlined"
                                  label={`${lesson.porcentaje}% de la sección`}
                                />
                                <Typography variant="caption" color="text.secondary">
                                  {pesoCurso}% del curso
                                </Typography>
                                {puedeVerContenido && lesson.contenido.length > 0 && (
                                  <IconButton
                                    size="small"
                                    onClick={() =>
                                      setExpandedLessons((prev) => ({
                                        ...prev,
                                        [lesson.id]: !prev[lesson.id],
                                      }))
                                    }
                                    title={
                                      expandedLessons[lesson.id]
                                        ? 'Ocultar recursos'
                                        : 'Ver recursos'
                                    }
                                  >
                                    {expandedLessons[lesson.id] ? (
                                      <KeyboardArrowUp fontSize="small" />
                                    ) : (
                                      <KeyboardArrowDown fontSize="small" />
                                    )}
                                  </IconButton>
                                )}
                              </Box>
                              {puedeVerContenido && expandedLessons[lesson.id] && (
                                <Box sx={{ pl: { xs: 2, md: 6 }, pr: 1, pb: 2 }}>
                                  <LessonContent contenido={lesson.contenido} />
                                </Box>
                              )}
                            </Box>
                          );
                        })}
                      </Box>
                    )}
                    <Divider />
                  </Box>
                ))}
              </CardContent>
            </Card>

            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3 }}>
              Descripción
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {course.description}
            </Typography>
            <Typography variant="body1" sx={{ mb: 2 }}>
              {course.fullDescription}
            </Typography>
          </Box>

          <Box sx={{ flex: 1 }}>
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                  Instructor
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Avatar
                    src={course.instructorAvatar}
                    sx={{ width: 56, height: 56, bgcolor: '#1e3a8a', fontWeight: 'bold' }}
                  >
                    {course.instructor.charAt(0)}
                  </Avatar>
                  <Box>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                      {course.instructor}
                    </Typography>
                    {(course.instructorAcademicTitle || course.instructorSpecialization) && (
                      <Typography variant="body2" color="text.secondary">
                        {[course.instructorAcademicTitle, course.instructorSpecialization]
                          .filter(Boolean)
                          .join(' · ')}
                      </Typography>
                    )}
                  </Box>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {course.instructorBio ||
                    'Instructor en EDUNOVA. Comparte su experiencia para ayudarte a dominar nuevas habilidades.'}
                </Typography>
                {course.instructorInstitution && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {course.instructorInstitution}
                  </Typography>
                )}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    icon={<Star />}
                    label={`${(course.instructorRating ?? 0).toFixed(1)} Rating`}
                    size="small"
                  />
                  <Chip
                    icon={<School />}
                    label={`${(course.instructorStudentsCount ?? 0).toLocaleString()} Estudiantes`}
                    size="small"
                  />
                  <Chip
                    icon={<PlayCircle />}
                    label={`${course.instructorCoursesCount ?? 0} Cursos`}
                    size="small"
                  />
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                  Este curso incluye
                </Typography>
                <List dense>
                  <ListItem>
                    <AccessTime sx={{ mr: 2, color: '#1e3a8a' }} />
                    <ListItemText primary={`${course.duration} de video on-demand`} />
                  </ListItem>
                  <ListItem>
                    <School sx={{ mr: 2, color: '#1e3a8a' }} />
                    <ListItemText primary={`${course.lecturesCount} recursos descargables`} />
                  </ListItem>
                  <ListItem>
                    <AccessTime sx={{ mr: 2, color: '#1e3a8a' }} />
                    <ListItemText primary="Acceso en móvil y TV" />
                  </ListItem>
                  <ListItem>
                    <Update sx={{ mr: 2, color: '#1e3a8a' }} />
                    <ListItemText primary="Acceso de por vida" />
                  </ListItem>
                  <ListItem>
                    <School sx={{ mr: 2, color: '#1e3a8a' }} />
                    <ListItemText primary="Certificado de finalización" />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </Container>

      <Dialog
        open={unenrollDialog}
        onClose={() => !unenrolling && setUnenrollDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Salir del curso</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            ¿Seguro que quieres salir de <strong>{course.title}</strong>? El
            curso dejará de aparecer en tu panel y tu progreso ya no se
            mostrará.
          </Typography>
          {unenrollError && (
            <Alert severity="error" sx={{ mt: 2 }} onClose={() => setUnenrollError('')}>
              {unenrollError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUnenrollDialog(false)} disabled={unenrolling}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleUnenroll}
            disabled={unenrolling}
          >
            {unenrolling ? 'Saliendo...' : 'Sí, salir del curso'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CourseDetail;
