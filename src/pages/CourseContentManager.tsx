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
  Checkbox,
} from '@mui/material';
import {
  ExpandMore,
  Add,
  Delete,
  Edit,
  ArrowUpward,
  ArrowDownward,
  VerticalAlignTop,
  VerticalAlignBottom,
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
import LessonContent from '../components/LessonContent';
import { ContentType } from '../types/content';
import {
  ContenidoLeccion,
  CursoContenido,
  PonderacionSeccionInput,
} from '../types/cursoContenido';
import { Resource } from '../types/resource';
import { useAuth } from '../context/AuthContext';

const PERCENTAGE_TOLERANCE = 0.01;

const redondearPorcentaje = (value: number): number =>
  Math.round(value * 100) / 100;

interface PonderacionEditorLeccion {
  id: string;
  titulo: string;
  porcentaje: number;
}

interface PonderacionEditorSeccion {
  id: string;
  titulo: string;
  porcentaje: number;
  lecciones: PonderacionEditorLeccion[];
}

const crearPonderacionEditor = (
  contenido: CursoContenido | null,
): PonderacionEditorSeccion[] =>
  (contenido?.secciones ?? []).map((seccion) => ({
    id: seccion.id,
    titulo: seccion.titulo,
    porcentaje: Number(seccion.porcentaje ?? 0),
    lecciones: seccion.lecciones.map((leccion) => ({
      id: leccion.id,
      titulo: leccion.titulo,
      porcentaje: Number(leccion.porcentaje ?? 0),
    })),
  }));

/** Reparte 100% en partes iguales, ajustando la última para evitar decimales. */
const repartirPorcentajes = (cantidad: number): number[] => {
  if (cantidad <= 0) return [];
  const base = redondearPorcentaje(100 / cantidad);
  return Array.from({ length: cantidad }, (_, index) =>
    index === cantidad - 1
      ? redondearPorcentaje(100 - base * (cantidad - 1))
      : base,
  );
};

const sumaPorcentajes = (valores: number[]): number =>
  redondearPorcentaje(
    valores.reduce((total, valor) => total + Number(valor || 0), 0),
  );

const sumaCercaDeCien = (valores: number[]): boolean =>
  Math.abs(sumaPorcentajes(valores) - 100) <= PERCENTAGE_TOLERANCE;

/** Reparte el peso del curso solo entre las secciones que tienen lecciones. */
const distribuirSeccionesEditor = (
  secciones: PonderacionEditorSeccion[],
): PonderacionEditorSeccion[] => {
  const conLecciones = secciones.filter(
    (seccion) => seccion.lecciones.length > 0,
  );
  if (conLecciones.length === 0) return secciones;

  const valores = repartirPorcentajes(conLecciones.length);
  let indice = 0;

  return secciones.map((seccion) => {
    if (seccion.lecciones.length === 0) {
      return { ...seccion, porcentaje: 0 };
    }
    return { ...seccion, porcentaje: valores[indice++] };
  });
};

const distribuirLeccionesEditor = (
  secciones: PonderacionEditorSeccion[],
  seccionId: string,
): PonderacionEditorSeccion[] =>
  secciones.map((seccion) => {
    if (seccion.id !== seccionId) return seccion;
    const valores = repartirPorcentajes(seccion.lecciones.length);
    return {
      ...seccion,
      lecciones: seccion.lecciones.map((leccion, index) => ({
        ...leccion,
        porcentaje: valores[index],
      })),
    };
  });

const distribuirTodoEditor = (
  secciones: PonderacionEditorSeccion[],
): PonderacionEditorSeccion[] =>
  distribuirSeccionesEditor(secciones).map((seccion) => {
    const valores = repartirPorcentajes(seccion.lecciones.length);
    return {
      ...seccion,
      lecciones: seccion.lecciones.map((leccion, index) => ({
        ...leccion,
        porcentaje: valores[index],
      })),
    };
  });

const validarPonderacion = (
  secciones: PonderacionEditorSeccion[],
): string | null => {
  if (secciones.length === 0) {
    return 'Agrega al menos una sección con lecciones antes de guardar.';
  }

  for (const seccion of secciones) {
    if (
      !Number.isFinite(seccion.porcentaje) ||
      seccion.porcentaje < 0 ||
      seccion.porcentaje > 100
    ) {
      return `El porcentaje de la sección "${seccion.titulo}" debe estar entre 0 y 100.`;
    }
  }

  if (!sumaCercaDeCien(secciones.map((seccion) => seccion.porcentaje))) {
    return `Los porcentajes de las secciones suman ${sumaPorcentajes(
      secciones.map((seccion) => seccion.porcentaje),
    )}%. Deben sumar 100%.`;
  }

  for (const seccion of secciones) {
    if (seccion.lecciones.length === 0) {
      if (seccion.porcentaje > 0) {
        return `La sección "${seccion.titulo}" no tiene lecciones. Asígnale 0% o agrega al menos una lección.`;
      }
      continue;
    }

    for (const leccion of seccion.lecciones) {
      if (
        !Number.isFinite(leccion.porcentaje) ||
        leccion.porcentaje < 0 ||
        leccion.porcentaje > 100
      ) {
        return `El porcentaje de la lección "${leccion.titulo}" debe estar entre 0 y 100.`;
      }
    }

    if (
      !sumaCercaDeCien(
        seccion.lecciones.map((leccion) => leccion.porcentaje),
      )
    ) {
      return `Las lecciones de la sección "${seccion.titulo}" suman ${sumaPorcentajes(
        seccion.lecciones.map((leccion) => leccion.porcentaje),
      )}%. Deben sumar 100%.`;
    }
  }

  return null;
};

const aPonderacionPayload = (
  secciones: PonderacionEditorSeccion[],
): PonderacionSeccionInput[] =>
  secciones.map((seccion) => ({
    id: seccion.id,
    porcentaje: redondearPorcentaje(seccion.porcentaje),
    lecciones: seccion.lecciones.map((leccion) => ({
      id: leccion.id,
      porcentaje: redondearPorcentaje(leccion.porcentaje),
    })),
  }));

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

  const [ponderacion, setPonderacion] = useState<PonderacionEditorSeccion[]>([]);
  const [ponderacionError, setPonderacionError] = useState('');
  const [ponderacionSuccess, setPonderacionSuccess] = useState('');
  const [guardandoPonderacion, setGuardandoPonderacion] = useState(false);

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
    descargable: true,
  });

  const [useExistingResource, setUseExistingResource] = useState(false);

  const cargarContenido = useCallback(async (): Promise<CursoContenido | null> => {
    if (!id) return null;

    setLoading(true);
    try {
      const data = await courseContentService.getContenidoCurso(id);
      setContenido(data);
      setError('');
      return data;
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudo cargar el contenido del curso.',
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    cargarContenido();
  }, [cargarContenido]);

  useEffect(() => {
    setPonderacion(crearPonderacionEditor(contenido));
  }, [contenido]);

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

  const esEdicionContenido = Boolean(contentDialog.contentId);

  const ponderacionGuardadaValida =
    !contenido || validarPonderacion(crearPonderacionEditor(contenido)) === null;

  const persistirPonderacion = async (
    editor: PonderacionEditorSeccion[],
  ): Promise<boolean> => {
    if (!id) return false;

    const validation = validarPonderacion(editor);
    if (validation) {
      setPonderacionError(validation);
      setPonderacionSuccess('');
      return false;
    }

    setGuardandoPonderacion(true);
    try {
      const actualizado = await courseContentService.guardarPonderacion(
        id,
        aPonderacionPayload(editor),
      );
      setContenido(actualizado);
      setPonderacionError('');
      setPonderacionSuccess('Ponderación guardada correctamente.');
      return true;
    } catch (saveError) {
      setPonderacionError(
        saveError instanceof Error
          ? saveError.message
          : 'No se pudo guardar la ponderación.',
      );
      setPonderacionSuccess('');
      return false;
    } finally {
      setGuardandoPonderacion(false);
    }
  };

  const handleGuardarPonderacion = () => persistirPonderacion(ponderacion);

  /**
   * Al agregar o quitar lecciones, intenta mantener la ponderación válida
   * repartiendo solo la sección afectada. Si el curso aún no tiene una
   * ponderación válida, no se fuerza nada y se avisa en la pestaña.
   */
  const ajustarPonderacionEstructural = async (
    contenidoActualizado: CursoContenido,
    seccionId: string,
  ): Promise<void> => {
    const editor = crearPonderacionEditor(contenidoActualizado);
    const seccion = editor.find((item) => item.id === seccionId);

    let ajustado = editor;
    if (seccion && seccion.lecciones.length > 0) {
      ajustado = distribuirLeccionesEditor(editor, seccionId);
    } else {
      ajustado = distribuirSeccionesEditor(editor);
    }

    if (!validarPonderacion(ajustado)) {
      await persistirPonderacion(ajustado);
    }
  };

  const handleAddLesson = async () => {
    if (!newLesson.title.trim() || !lessonDialog.sectionId) return;

    const sectionId = lessonDialog.sectionId;
    const seccion = secciones.find((item) => item.id === sectionId);

    try {
      await courseContentService.crearLeccion(sectionId, {
        titulo: newLesson.title.trim(),
        orden: seccion ? seccion.lecciones.length : 0,
      });
      const actualizado = await cargarContenido();
      if (actualizado) {
        await ajustarPonderacionEstructural(actualizado, sectionId);
      }
      setNewLesson({ title: '', sectionId: '' });
      setLessonDialog({ open: false, sectionId: '', lessonId: '' });
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'No se pudo crear la lección.',
      );
    }
  };

  const handleEditContent = (lessonId: string, content: ContenidoLeccion) => {
    setNewContent({
      type: content.tipo,
      title: content.titulo,
      url: content.url || '',
      content: content.contenido || '',
      resourceId: '',
      descargable: content.descargable !== false,
    });
    setUseExistingResource(false);
    setContentDialog({ open: true, lessonId, contentId: content.id });
  };

  const resetContenidoForm = () => {
    setNewContent({
      type: 'video',
      title: '',
      url: '',
      content: '',
      resourceId: '',
      descargable: true,
    });
    setUseExistingResource(false);
  };

  const cerrarContenidoDialog = () => {
    setContentDialog({ open: false, lessonId: '', contentId: '' });
    resetContenidoForm();
  };

  const handleAddContent = async () => {
    const esTextoLibre = newContent.type === 'text';
    const titulo = newContent.title.trim() || (esTextoLibre ? 'Texto libre' : '');
    if (!titulo || !contentDialog.lessonId) return;

    let contentUrl = newContent.url;
    const contentText = newContent.content;

    if (esTextoLibre && !contentText.trim()) return;

    // Si se seleccionó un recurso existente, usar su URL.
    if (useExistingResource && newContent.resourceId) {
      const resource = recursos.find((item) => item.id === newContent.resourceId);
      if (resource) {
        contentUrl = resource.url;
      }
    }

    try {
      if (contentDialog.contentId) {
        await courseContentService.editarContenido(contentDialog.contentId, {
          titulo,
          url: newContent.type === 'text' ? undefined : contentUrl,
          contenido: newContent.type === 'text' ? contentText : undefined,
          descargable:
            newContent.type === 'text' ? undefined : newContent.descargable,
        });
      } else {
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

        await courseContentService.crearContenido(contentDialog.lessonId, {
          tipo: newContent.type,
          titulo,
          url: newContent.type === 'text' ? undefined : contentUrl,
          contenido: newContent.type === 'text' ? contentText : undefined,
          descargable: newContent.type === 'text' ? undefined : newContent.descargable,
          orden,
        });
      }

      await cargarContenido();
      resetContenidoForm();
      setContentDialog({ open: false, lessonId: '', contentId: '' });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : contentDialog.contentId
          ? 'No se pudo actualizar el contenido.'
          : 'No se pudo agregar el contenido.',
      );
    }
  };

  /**
   * Mueve un contenido dentro de su lección y guarda el nuevo orden.
   * `destino` es el índice final (0 = primero, length - 1 = último).
   */
  const handleMoveContent = async (
    lessonId: string,
    contentId: string,
    destino: number,
  ) => {
    const leccion = contenido?.secciones
      .flatMap((seccion) => seccion.lecciones)
      .find((item) => item.id === lessonId);
    if (!leccion) return;

    const ordenados = [...leccion.contenido].sort((a, b) => a.orden - b.orden);
    const actual = ordenados.findIndex((item) => item.id === contentId);
    if (actual < 0) return;

    const indiceDestino = Math.max(0, Math.min(destino, ordenados.length - 1));
    if (indiceDestino === actual) return;

    const [movido] = ordenados.splice(actual, 1);
    ordenados.splice(indiceDestino, 0, movido);

    try {
      await courseContentService.reordenarContenidos(
        lessonId,
        ordenados.map((item) => item.id),
      );
      await cargarContenido();
    } catch (moveError) {
      setError(
        moveError instanceof Error
          ? moveError.message
          : 'No se pudo cambiar el orden del contenido.',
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
    const seccion = contenido?.secciones.find((item) =>
      item.lecciones.some((leccion) => leccion.id === lessonId),
    );

    try {
      await courseContentService.eliminarLeccion(lessonId);
      const actualizado = await cargarContenido();
      if (actualizado && seccion) {
        await ajustarPonderacionEstructural(actualizado, seccion.id);
      }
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

  const getContentTypeLabel = (type: ContentType) => {
    switch (type) {
      case 'video':
        return 'VIDEO';
      case 'pdf':
        return 'PDF';
      case 'text':
        return 'TEXTO LIBRE';
      case 'image':
        return 'IMAGEN';
      case 'file':
        return 'ARCHIVO';
      default:
        return 'ARCHIVO';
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
          <Tab label="Ponderación" />
          <Tab label="Recursos" />
          <Tab label="Vista Previa" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              Secciones del Curso
            </Typography>

            {!loading && contenido && !ponderacionGuardadaValida && (
              <Alert severity="warning" sx={{ mb: 3 }}>
                La ponderación de este curso aún no es válida. Los alumnos
                necesitan que las secciones sumen 100% y que cada sección con
                lecciones reparta 100% entre sus lecciones.{' '}
                <Button size="small" onClick={() => setTabValue(1)}>
                  Configurar ponderación
                </Button>
              </Alert>
            )}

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
                                onClick={() => {
                                  resetContenidoForm();
                                  setContentDialog({
                                    open: true,
                                    lessonId: lesson.id,
                                    contentId: '',
                                  });
                                }}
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
                              {[...lesson.contenido]
                                .sort((a, b) => a.orden - b.orden)
                                .map((content, contentIndex, ordenados) => (
                                <Box
                                  key={content.id}
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    p: 2,
                                    backgroundColor: 'rgba(255,255,255,0.06)',
                                    border: '1px solid rgba(255,255,255,0.12)',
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
                                  <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                      {contentIndex + 1}. {content.titulo}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {getContentTypeLabel(content.tipo)}
                                    </Typography>
                                  </Box>
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 0.25,
                                      flexShrink: 0,
                                    }}
                                  >
                                    <IconButton
                                      size="small"
                                      title="Mover al inicio"
                                      disabled={contentIndex === 0}
                                      onClick={() =>
                                        handleMoveContent(lesson.id, content.id, 0)
                                      }
                                    >
                                      <VerticalAlignTop fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      title="Mover una posición arriba"
                                      disabled={contentIndex === 0}
                                      onClick={() =>
                                        handleMoveContent(
                                          lesson.id,
                                          content.id,
                                          contentIndex - 1,
                                        )
                                      }
                                    >
                                      <ArrowUpward fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      title="Mover una posición abajo"
                                      disabled={contentIndex === ordenados.length - 1}
                                      onClick={() =>
                                        handleMoveContent(
                                          lesson.id,
                                          content.id,
                                          contentIndex + 1,
                                        )
                                      }
                                    >
                                      <ArrowDownward fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      title="Mover al final"
                                      disabled={contentIndex === ordenados.length - 1}
                                      onClick={() =>
                                        handleMoveContent(
                                          lesson.id,
                                          content.id,
                                          ordenados.length - 1,
                                        )
                                      }
                                    >
                                      <VerticalAlignBottom fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      color="primary"
                                      title="Editar contenido"
                                      onClick={() =>
                                        handleEditContent(lesson.id, content)
                                      }
                                    >
                                      <Edit fontSize="small" />
                                    </IconButton>
                                    <IconButton
                                      size="small"
                                      color="error"
                                      title="Eliminar contenido"
                                      onClick={() => handleDeleteContent(content.id)}
                                    >
                                      <Delete fontSize="small" />
                                    </IconButton>
                                  </Box>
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
            Define cuánto aporta cada sección al curso (debe sumar 100%) y
            cuánto aporta cada lección dentro de su sección (también 100%). El
            progreso del alumno se calcula con estos porcentajes.
          </Alert>

          {ponderacionError && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              onClose={() => setPonderacionError('')}
            >
              {ponderacionError}
            </Alert>
          )}
          {ponderacionSuccess && (
            <Alert
              severity="success"
              sx={{ mb: 2 }}
              onClose={() => setPonderacionSuccess('')}
            >
              {ponderacionSuccess}
            </Alert>
          )}

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
            <Button
              variant="outlined"
              onClick={() => {
                setPonderacion((actual) => distribuirTodoEditor(actual));
                setPonderacionError('');
                setPonderacionSuccess('');
              }}
            >
              Distribuir todo automáticamente
            </Button>
            <Button
              variant="outlined"
              disabled={guardandoPonderacion}
              onClick={() => {
                setPonderacion(crearPonderacionEditor(contenido));
                setPonderacionError('');
                setPonderacionSuccess('');
              }}
            >
              Descartar cambios
            </Button>
            <Button
              variant="contained"
              onClick={handleGuardarPonderacion}
              disabled={guardandoPonderacion || loading}
            >
              {guardandoPonderacion ? 'Guardando…' : 'Guardar ponderación'}
            </Button>
          </Box>

          <Alert
            severity={
              sumaCercaDeCien(
                ponderacion.map((seccion) => seccion.porcentaje),
              )
                ? 'success'
                : 'warning'
            }
            sx={{ mb: 3 }}
          >
            Secciones:{' '}
            <strong>
              {sumaPorcentajes(
                ponderacion.map((seccion) => seccion.porcentaje),
              )}
              %
            </strong>{' '}
            de 100%.
          </Alert>

          {loading ? (
            <Alert severity="info">Cargando contenido del curso…</Alert>
          ) : ponderacion.length === 0 ? (
            <Alert severity="info">
              Este curso todavía no tiene secciones. Crea el curso con al menos
              una sección.
            </Alert>
          ) : (
            ponderacion.map((section, index) => {
              const totalLecciones = sumaPorcentajes(
                section.lecciones.map((leccion) => leccion.porcentaje),
              );
              const leccionesValidas =
                section.lecciones.length > 0 &&
                sumaCercaDeCien(
                  section.lecciones.map((leccion) => leccion.porcentaje),
                );

              return (
                <Card key={section.id} sx={{ mb: 2 }}>
                  <CardContent>
                    <Box
                      sx={{
                        display: 'flex',
                        gap: 2,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        mb: 2,
                      }}
                    >
                      <Typography
                        variant="h6"
                        sx={{ flex: 1, minWidth: 200 }}
                      >
                        {index + 1}. {section.titulo}
                      </Typography>
                      <Chip
                        label={`${section.lecciones.length} lecciones`}
                        size="small"
                      />
                      <TextField
                        label="% del curso"
                        type="number"
                        size="small"
                        value={section.porcentaje}
                        onChange={(e) => {
                          const porcentaje = parseFloat(e.target.value) || 0;
                          setPonderacion((actual) =>
                            actual.map((item) =>
                              item.id === section.id
                                ? { ...item, porcentaje }
                                : item,
                            ),
                          );
                          setPonderacionSuccess('');
                        }}
                        slotProps={{
                          htmlInput: { min: '0', max: '100', step: '0.01' },
                        }}
                        sx={{ width: 150 }}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={section.lecciones.length === 0}
                        onClick={() =>
                          setPonderacion((actual) =>
                            distribuirLeccionesEditor(actual, section.id),
                          )
                        }
                      >
                        Distribuir lecciones
                      </Button>
                    </Box>

                    {section.lecciones.length === 0 ? (
                      <Alert
                        severity={section.porcentaje > 0 ? 'warning' : 'info'}
                      >
                        {section.porcentaje > 0
                          ? 'Esta sección tiene porcentaje pero no lecciones. Asígnale 0% o agrega lecciones.'
                          : 'Esta sección no tiene lecciones y no aporta progreso.'}
                      </Alert>
                    ) : (
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 1.5,
                        }}
                      >
                        {section.lecciones.map((leccion) => (
                          <Box
                            key={leccion.id}
                            sx={{
                              display: 'flex',
                              gap: 2,
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              p: 1.5,
                              backgroundColor: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.12)',
                              borderRadius: 1,
                            }}
                          >
                            <Typography
                              variant="body1"
                              sx={{ flex: 1, minWidth: 180 }}
                            >
                              {leccion.titulo}
                            </Typography>
                            <TextField
                              label="% de la sección"
                              type="number"
                              size="small"
                              value={leccion.porcentaje}
                              onChange={(e) => {
                                const porcentaje =
                                  parseFloat(e.target.value) || 0;
                                setPonderacion((actual) =>
                                  actual.map((item) =>
                                    item.id === section.id
                                      ? {
                                          ...item,
                                          lecciones: item.lecciones.map(
                                            (lesson) =>
                                              lesson.id === leccion.id
                                                ? { ...lesson, porcentaje }
                                                : lesson,
                                          ),
                                        }
                                      : item,
                                  ),
                                );
                                setPonderacionSuccess('');
                              }}
                              slotProps={{
                                htmlInput: {
                                  min: '0',
                                  max: '100',
                                  step: '0.01',
                                },
                              }}
                              sx={{ width: 160 }}
                            />
                            <Chip
                              size="small"
                              label={`${redondearPorcentaje(
                                (section.porcentaje *
                                  leccion.porcentaje) /
                                  100,
                              )}% del curso`}
                            />
                          </Box>
                        ))}

                        <Alert
                          severity={leccionesValidas ? 'success' : 'warning'}
                        >
                          Subtotal de lecciones:{' '}
                          <strong>{totalLecciones}%</strong> de 100%.
                        </Alert>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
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

        <TabPanel value={tabValue} index={3}>
          <Alert severity="info" sx={{ mb: 3 }}>
            Vista previa de cómo verán los estudiantes el contenido del curso
          </Alert>
          {loading ? (
            <Alert severity="info">Cargando contenido del curso…</Alert>
          ) : secciones.length === 0 ? (
            <Alert severity="info">
              Este curso todavía no tiene secciones ni contenido para previsualizar.
            </Alert>
          ) : (
            secciones.map((section, sectionIndex) => (
              <Card key={section.id} sx={{ mb: 3 }}>
                <CardContent>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                      flexWrap: 'wrap',
                      mb: 2,
                    }}
                  >
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      Sección {sectionIndex + 1}: {section.titulo}
                    </Typography>
                    <Chip
                      size="small"
                      label={`${section.lecciones.length} lecciones`}
                    />
                  </Box>
                  {section.lecciones.length === 0 ? (
                    <Alert severity="info">
                      Esta sección todavía no tiene lecciones.
                    </Alert>
                  ) : (
                    section.lecciones.map((leccion, lessonIndex) => (
                      <Box
                        key={leccion.id}
                        sx={{
                          mb: 2,
                          p: 2,
                          borderRadius: 2,
                          border: '1px solid rgba(255,255,255,0.12)',
                        }}
                      >
                        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
                          Lección {lessonIndex + 1}: {leccion.titulo}
                        </Typography>
                        <LessonContent
                          contenido={leccion.contenido}
                          emptyMessage="Esta lección todavía no tiene recursos."
                        />
                      </Box>
                    ))
                  )}
                </CardContent>
              </Card>
            ))
          )}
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

      {/* Dialog para agregar o editar contenido */}
      <Dialog open={contentDialog.open} onClose={cerrarContenidoDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {esEdicionContenido
            ? 'Editar Contenido de la Lección'
            : 'Agregar Contenido a la Lección'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Tipo de Contenido</InputLabel>
              <Select
                value={newContent.type}
                label="Tipo de Contenido"
                disabled={esEdicionContenido}
                onChange={(e) => {
                  setNewContent({ ...newContent, type: e.target.value as ContentType });
                  setUseExistingResource(false);
                }}
              >
                <MenuItem value="video">🎥 Video</MenuItem>
                <MenuItem value="pdf">📄 PDF</MenuItem>
                <MenuItem value="text">📝 Texto libre</MenuItem>
                <MenuItem value="image">🖼️ Imagen</MenuItem>
                <MenuItem value="file">📎 Archivo</MenuItem>
              </Select>
            </FormControl>

            {newContent.type !== 'text' && !esEdicionContenido && (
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

            {useExistingResource && newContent.type !== 'text' && !esEdicionContenido ? (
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
                    label="Texto libre"
                    value={newContent.content}
                    onChange={(e) => setNewContent({ ...newContent, content: e.target.value })}
                    multiline
                    minRows={6}
                    sx={{ mb: 2 }}
                    placeholder="Escribe aquí el contenido que verá el alumno..."
                    helperText="Este texto se mostrará directamente en la lección. Puedes usar saltos de línea."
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

                    <FormControlLabel
                      sx={{ mb: 2, alignItems: 'flex-start', ml: 0 }}
                      control={
                        <Checkbox
                          checked={newContent.descargable}
                          onChange={(e) =>
                            setNewContent({
                              ...newContent,
                              descargable: e.target.checked,
                            })
                          }
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Permitir que los alumnos descarguen este archivo
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Desactívalo si el recurso es solo para consulta (por ejemplo, material
                            protegido por derechos de autor). El alumno podrá verlo dentro de la
                            plataforma, pero se ocultarán los botones de descarga.
                          </Typography>
                        </Box>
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
          <Button onClick={cerrarContenidoDialog}>Cancelar</Button>
          <Button onClick={handleAddContent} variant="contained">
            {esEdicionContenido ? 'Guardar cambios' : 'Agregar Contenido'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CourseContentManager;
