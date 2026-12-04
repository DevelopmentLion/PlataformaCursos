import React, { useCallback, useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  Button,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Tabs,
  Tab,
  Card,
  CardContent,
  Radio,
  RadioGroup,
  FormControlLabel,
} from '@mui/material';
import {
  ExpandMore,
  Add,
  Delete,
  VideoLibrary,
  PictureAsPdf,
  Description,
  Image,
  AttachFile,
  ArrowBack,
  FolderOpen,
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { resourceService } from '../services/resourceService';
import { courseContentService } from '../services/courseContentService';
import { ContentType } from '../types/content';
import { CursoContenido } from '../types/cursoContenido';
import { Resource } from '../types/resource';
import { useAuth } from '../context/AuthContext';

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

const CourseContentManager: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { isInstructor, isSuperAdmin } = useAuth();
  const course = courseService.getCourseById(id || '');

  const getBackPath = () => {
    if (isInstructor) return '/admin/instructor';
    if (isSuperAdmin) return '/admin/super';
    return '/admin';
  };
  const [tabValue, setTabValue] = useState(0);
  const [lessonDialog, setLessonDialog] = useState({
    open: false,
    sectionId: '',
    lessonId: '',
  });
  const [contentDialog, setContentDialog] = useState({
    open: false,
    lessonId: '',
    contentId: '',
  });

  const [contenido, setContenido] = useState<CursoContenido | null>(null);
  const [recursos, setRecursos] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newLesson, setNewLesson] = useState({
    title: '',
    sectionId: '',
  });

  const [newContent, setNewContent] = useState({
    type: 'video' as ContentType,
    title: '',
    url: '',
    content: '',
    resourceId: '',
  });

  const [useExistingResource, setUseExistingResource] = useState(false);

  const cargarContenido = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    try {
      const data = await courseContentService.getContenidoCurso(id);
      setContenido(data);
      setError('');
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudo cargar el contenido del curso.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    cargarContenido();
  }, [cargarContenido]);

  useEffect(() => {
    let cancelled = false;

    resourceService
      .getAllResources()
      .then((resources) => {
        if (!cancelled) setRecursos(resources);
      })
      .catch(() => {
        if (!cancelled) setRecursos([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const secciones = contenido?.secciones || [];

  const recursosFiltrados = recursos.filter(
    (resource) => resource.type === newContent.type,
  );

  const handleAddLesson = async () => {
    if (!newLesson.title.trim() || !lessonDialog.sectionId) return;

    const seccion = secciones.find((item) => item.id === lessonDialog.sectionId);

    try {
      await courseContentService.crearLeccion(lessonDialog.sectionId, {
        titulo: newLesson.title.trim(),
        orden: seccion ? seccion.lecciones.length : 0,
      });
      await cargarContenido();
      setNewLesson({ title: '', sectionId: '' });
      setLessonDialog({ open: false, sectionId: '', lessonId: '' });
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'No se pudo crear la lección.',
      );
    }
  };

  const handleAddContent = async () => {
    if (!newContent.title.trim() || !contentDialog.lessonId) return;

    let contentUrl = newContent.url;
    const contentText = newContent.content;

    // Si se seleccionó un recurso existente, usar su URL.
    if (useExistingResource && newContent.resourceId) {
      const resource = recursos.find((item) => item.id === newContent.resourceId);
      if (resource) {
        contentUrl = resource.url;
      }
    }

    let orden = 0;
    if (contenido) {
      for (const seccion of contenido.secciones) {
        const leccion = seccion.lecciones.find(
          (item) => item.id === contentDialog.lessonId,
        );
        if (leccion) {
          orden = leccion.contenido.length;
          break;
        }
      }
    }

    try {
      await courseContentService.crearContenido(contentDialog.lessonId, {
        tipo: newContent.type,
        titulo: newContent.title.trim(),
        url: newContent.type === 'text' ? undefined : contentUrl,
        contenido: newContent.type === 'text' ? contentText : undefined,
        orden,
      });
      await cargarContenido();
      setNewContent({ type: 'video', title: '', url: '', content: '', resourceId: '' });
      setUseExistingResource(false);
      setContentDialog({ open: false, lessonId: '', contentId: '' });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'No se pudo agregar el contenido.',
      );
    }
  };

  const handleDeleteContent = async (contentId: string) => {
    try {
      await courseContentService.eliminarContenido(contentId);
      await cargarContenido();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'No se pudo eliminar el contenido.',
      );
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    try {
      await courseContentService.eliminarLeccion(lessonId);
      await cargarContenido();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'No se pudo eliminar la lección.',
      );
    }
  };

  const getContentTypeIcon = (type: ContentType) => {
    switch (type) {
      case 'video':
        return <VideoLibrary />;
      case 'pdf':
        return <PictureAsPdf />;
      case 'text':
        return <Description />;
      case 'image':
        return <Image />;
      case 'file':
        return <AttachFile />;
      default:
        return <AttachFile />;
    }
  };

  const getContentTypeColor = (type: ContentType) => {
    switch (type) {
      case 'video':
        return '#f59e0b';
      case 'pdf':
        return '#ef4444';
      case 'text':
        return '#3b82f6';
      case 'image':
        return '#10b981';
      case 'file':
        return '#64748b';
      default:
        return '#64748b';
    }
  };

  if (!course) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Typography variant="h6">Curso no encontrado</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate(getBackPath())}
        sx={{ mb: 3 }}
      >
        Volver al Panel
      </Button>

      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
        Gestión de Contenido: {course.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Administra el contenido del curso: videos, archivos, recursos, etc.
      </Typography>

      <Paper elevation={2} sx={{ mb: 4 }}>
        <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
          <Tab label="Lecciones" />
          <Tab label="Recursos" />
          <Tab label="Vista Previa" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              Secciones del Curso
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
                {error}
              </Alert>
            )}

            {loading ? (
              <Alert severity="info">Cargando contenido del curso…</Alert>
            ) : secciones.length === 0 ? (
              <Alert severity="info">
                Este curso todavía no tiene secciones. Crea el curso con al menos una sección.
              </Alert>
            ) : (
              secciones.map((section, index) => (
                <Accordion key={section.id} defaultExpanded={index === 0}>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                      <Typography variant="h6">{section.titulo}</Typography>
                      <Chip label={`${section.lecciones.length} lecciones`} size="small" />
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box sx={{ mb: 2 }}>
                      <Button
                        variant="outlined"
                        startIcon={<Add />}
                        onClick={() => {
                          setLessonDialog({ open: true, sectionId: section.id, lessonId: '' });
                        }}
                      >
                        Agregar Lección
                      </Button>
                    </Box>

                    {section.lecciones.map((lesson) => (
                      <Card key={lesson.id} sx={{ mb: 2 }}>
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h6">{lesson.titulo}</Typography>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<Add />}
                                onClick={() => setContentDialog({ open: true, lessonId: lesson.id, contentId: '' })}
                              >
                                Agregar Contenido
                              </Button>
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDeleteLesson(lesson.id)}
                                title="Eliminar lección"
                              >
                                <Delete />
                              </IconButton>
                            </Box>
                          </Box>

                          {lesson.contenido.length > 0 ? (
                            <Box sx={{ mt: 2 }}>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                Contenido de la lección:
                              </Typography>
                              {lesson.contenido.map((content) => (
                                <Box
                                  key={content.id}
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    p: 2,
                                    backgroundColor: '#f8fafc',
                                    borderRadius: 1,
                                    mb: 1,
                                  }}
                                >
                                  <Box
                                    sx={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: 1,
                                      backgroundColor: getContentTypeColor(content.tipo),
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: 'white',
                                    }}
                                  >
                                    {getContentTypeIcon(content.tipo)}
                                  </Box>
                                  <Box sx={{ flex: 1 }}>
                                    <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                      {content.titulo}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {content.tipo.toUpperCase()}
                                    </Typography>
                                  </Box>
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => handleDeleteContent(content.id)}
                                  >
                                    <Delete fontSize="small" />
                                  </IconButton>
                                </Box>
                              ))}
                            </Box>
                          ) : (
                            <Alert severity="info" sx={{ mt: 2 }}>
                              Esta lección no tiene contenido aún
                            </Alert>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </AccordionDetails>
                </Accordion>
              ))
            )}
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Aquí podrás subir y gestionar los recursos del curso como videos, PDFs, imágenes y otros archivos.
          </Alert>
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <FolderOpen sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
            <Typography variant="h6" sx={{ mb: 2 }}>
              Gestión de Recursos
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Sube y gestiona los recursos de tu curso
            </Typography>
            <Button
              variant="contained"
              startIcon={<FolderOpen />}
              onClick={() => navigate(`/admin/courses/${id}/resources`)}
            >
              Ir a Gestión de Recursos
            </Button>
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Vista previa de cómo verán los estudiantes el contenido del curso
          </Alert>
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <VideoLibrary sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
            <Typography variant="h6" sx={{ mb: 2 }}>
              Vista Previa del Curso
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Próximamente: Vista previa del contenido para estudiantes
            </Typography>
          </Box>
        </TabPanel>
      </Paper>

      {/* Dialog para agregar lección */}
      <Dialog open={lessonDialog.open} onClose={() => setLessonDialog({ open: false, sectionId: '', lessonId: '' })} maxWidth="sm" fullWidth>
        <DialogTitle>Agregar Nueva Lección</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Título de la lección"
            value={newLesson.title}
            onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
            sx={{ mt: 2 }}
            placeholder="Ej: Introducción a React"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLessonDialog({ open: false, sectionId: '', lessonId: '' })}>Cancelar</Button>
          <Button onClick={handleAddLesson} variant="contained">
            Agregar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para agregar contenido */}
      <Dialog open={contentDialog.open} onClose={() => setContentDialog({ open: false, lessonId: '', contentId: '' })} maxWidth="md" fullWidth>
        <DialogTitle>Agregar Contenido a la Lección</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Tipo de Contenido</InputLabel>
              <Select
                value={newContent.type}
                label="Tipo de Contenido"
                onChange={(e) => {
                  setNewContent({ ...newContent, type: e.target.value as ContentType });
                  setUseExistingResource(false);
                }}
              >
                <MenuItem value="video">🎥 Video</MenuItem>
                <MenuItem value="pdf">📄 PDF</MenuItem>
                <MenuItem value="text">📝 Texto</MenuItem>
                <MenuItem value="image">🖼️ Imagen</MenuItem>
                <MenuItem value="file">📎 Archivo</MenuItem>
              </Select>
            </FormControl>

            {newContent.type !== 'text' && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" sx={{ mb: 2, fontWeight: 500 }}>
                  Fuente del contenido:
                </Typography>
                <RadioGroup
                  value={useExistingResource ? 'existing' : 'new'}
                  onChange={(e) => setUseExistingResource(e.target.value === 'existing')}
                >
                  <FormControlLabel
                    value="existing"
                    control={<Radio />}
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FolderOpen fontSize="small" />
                        <span>Seleccionar de recursos subidos</span>
                      </Box>
                    }
                  />
                  <FormControlLabel
                    value="new"
                    control={<Radio />}
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AttachFile fontSize="small" />
                        <span>Ingresar URL o subir nuevo archivo</span>
                      </Box>
                    }
                  />
                </RadioGroup>
              </Box>
            )}

            {useExistingResource && newContent.type !== 'text' ? (
              <Box sx={{ mb: 2 }}>
                <FormControl fullWidth>
                  <InputLabel>Seleccionar Recurso</InputLabel>
                  <Select
                    value={newContent.resourceId}
                    label="Seleccionar Recurso"
                    onChange={(e) => {
                      const resource = recursos.find(
                        (item) => item.id === e.target.value,
                      );
                      setNewContent({
                        ...newContent,
                        resourceId: e.target.value,
                        title: resource?.title || newContent.title,
                        url: resource?.url || '',
                      });
                    }}
                  >
                    {recursosFiltrados.map((resource) => (
                      <MenuItem key={resource.id} value={resource.id}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {getContentTypeIcon(newContent.type)}
                          <span>{resource.title}</span>
                          <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                            ({resource.fileSize})
                          </Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                {recursosFiltrados.length === 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      No hay recursos de este tipo subidos
                    </Alert>
                    <Button
                      variant="outlined"
                      startIcon={<FolderOpen />}
                      onClick={() => navigate(`/admin/courses/${id}/resources`)}
                      fullWidth
                    >
                      Ir a Gestión de Recursos
                    </Button>
                  </Box>
                )}
              </Box>
            ) : (
              <>
                <TextField
                  fullWidth
                  label="Título del contenido"
                  value={newContent.title}
                  onChange={(e) => setNewContent({ ...newContent, title: e.target.value })}
                  sx={{ mb: 2 }}
                  placeholder="Ej: Video 1 - Fundamentos"
                />

                {newContent.type === 'text' ? (
                  <TextField
                    fullWidth
                    label="Contenido de texto"
                    value={newContent.content}
                    onChange={(e) => setNewContent({ ...newContent, content: e.target.value })}
                    multiline
                    rows={6}
                    sx={{ mb: 2 }}
                    placeholder="Escribe el contenido de texto aquí..."
                  />
                ) : (
                  <>
                    <TextField
                      fullWidth
                      label="URL del contenido"
                      value={newContent.url}
                      onChange={(e) => setNewContent({ ...newContent, url: e.target.value })}
                      sx={{ mb: 2 }}
                      placeholder={
                        newContent.type === 'video'
                          ? 'https://youtube.com/watch?v=...'
                          : newContent.type === 'pdf'
                          ? 'https://ejemplo.com/documento.pdf'
                          : newContent.type === 'image'
                          ? 'https://ejemplo.com/imagen.jpg'
                          : 'https://ejemplo.com/archivo'
                      }
                      helperText={
                        newContent.type === 'video'
                          ? 'Pega la URL del video (YouTube, Vimeo, etc.)'
                          : 'Pega la URL del archivo o sube uno nuevo'
                      }
                    />

                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        O sube un archivo nuevo:
                      </Typography>
                      <Box
                        sx={{
                          border: '2px dashed #cbd5e1',
                          borderRadius: 2,
                          p: 4,
                          textAlign: 'center',
                          cursor: 'pointer',
                          '&:hover': { borderColor: '#1e3a8a' },
                        }}
                      >
                        <AttachFile sx={{ fontSize: 48, color: '#cbd5e1', mb: 2 }} />
                        <Typography variant="body2" color="text.secondary">
                          Arrastra un archivo aquí o haz clic para seleccionar
                        </Typography>
                      </Box>
                    </Box>
                  </>
                )}
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setContentDialog({ open: false, lessonId: '', contentId: '' })}>Cancelar</Button>
          <Button onClick={handleAddContent} variant="contained">
            Agregar Contenido
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CourseContentManager;
