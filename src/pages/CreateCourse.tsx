import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Alert,
  Card,
  CardContent,
  Radio,
  RadioGroup,
  FormControlLabel,
} from '@mui/material';
import { Add, Delete, ArrowBack, Image, FolderOpen } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { courseService } from '../services/courseService';
import { resourceService } from '../services/resourceService';
import { courseContentService } from '../services/courseContentService';
import { Course, CourseSection } from '../types/course';
import { Resource } from '../types/resource';
import { useAuth } from '../context/AuthContext';

const PERCENTAGE_TOLERANCE = 0.01;

const redondearPorcentaje = (value: number): number =>
  Math.round(value * 100) / 100;

const sumaPorcentajes = (sections: CourseSection[]): number =>
  redondearPorcentaje(
    sections.reduce(
      (total, section) => total + Number(section.porcentaje ?? 0),
      0,
    ),
  );

const porcentajesCompletos = (sections: CourseSection[]): boolean =>
  Math.abs(sumaPorcentajes(sections) - 100) <= PERCENTAGE_TOLERANCE;

/** Reparte 100% en partes iguales entre las secciones indicadas. */
const distribuirSecciones = (sections: CourseSection[]): CourseSection[] => {
  if (sections.length === 0) return sections;

  const base = redondearPorcentaje(100 / sections.length);
  return sections.map((section, index) => ({
    ...section,
    porcentaje:
      index === sections.length - 1
        ? redondearPorcentaje(100 - base * (sections.length - 1))
        : base,
  }));
};

/** Si el curso aún no tiene ponderación, sugiere una distribución inicial. */
const conPorcentajesSugeridos = (
  sections: CourseSection[],
): CourseSection[] =>
  sumaPorcentajes(sections) <= 0 ? distribuirSecciones(sections) : sections;

const CreateCourse: React.FC = () => {
  const navigate = useNavigate();
  const { id: courseId } = useParams<{ id: string }>();
  const isEditing = Boolean(courseId);
  const { user, isInstructor, isSuperAdmin } = useAuth();
  const [error, setError] = useState('');
  const [loadingCourse, setLoadingCourse] = useState(isEditing);
  const [thumbnailError, setThumbnailError] = useState(false);
  // Conserva el dueño original para no reasignar el curso al guardar.
  const [originalInstructorId, setOriginalInstructorId] = useState<string | undefined>();

  const getBackPath = () => {
    if (isInstructor) return '/admin/instructor';
    if (isSuperAdmin) return '/admin/super';
    return '/admin';
  };

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructor: isInstructor ? `${user?.firstName} ${user?.lastName}` : '',
    thumbnail: '',
    price: '',
    duration: '',
    lecturesCount: '',
    category: '',
    level: 'Beginner' as 'Beginner' | 'Intermediate' | 'Advanced',
    language: 'Español',
    lastUpdated: new Date().toLocaleDateString('es-ES', { month: '2-digit', year: 'numeric' }),
    bestseller: false,
    fullDescription: '',
  });

  const [learningObjectives, setLearningObjectives] = useState<string[]>(['']);
  const [sections, setSections] = useState<CourseSection[]>([
    { id: '1', title: '', lessonsCount: 0, duration: '', porcentaje: 100 },
  ]);

  const [useExistingThumbnail, setUseExistingThumbnail] = useState(false);
  const [selectedThumbnailId, setSelectedThumbnailId] = useState('');
  const [imageResources, setImageResources] = useState<Resource[]>([]);

  useEffect(() => {
    let cancelled = false;
    resourceService
      .getResourcesByType('image')
      .then((resources) => {
        if (!cancelled) setImageResources(resources);
      })
      .catch(() => {
        if (!cancelled) setImageResources([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Carga el curso y su contenido cuando se abre el formulario en modo edición.
  useEffect(() => {
    if (!courseId) return;

    let cancelled = false;

    const loadCourse = async () => {
      setLoadingCourse(true);
      setError('');

      try {
        let course = courseService.getCourseById(courseId);

        if (!course) {
          await courseService.refreshFromApi();
          course = courseService.getCourseById(courseId);
        }

        if (!course) {
          if (!cancelled) setError('No se encontró el curso que quieres editar.');
          return;
        }

        if (cancelled) return;

        setOriginalInstructorId(course.instructorId);
        setFormData({
          title: course.title,
          description: course.description,
          instructor:
            course.instructor ||
            `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
          thumbnail: course.thumbnail || '',
          price: course.price ? String(course.price) : '',
          duration: course.duration || '',
          lecturesCount: course.lecturesCount ? String(course.lecturesCount) : '',
          category: course.category || '',
          level: course.level || 'Beginner',
          language: course.language || 'Español',
          lastUpdated:
            course.lastUpdated ||
            new Date().toLocaleDateString('es-ES', {
              month: '2-digit',
              year: 'numeric',
            }),
          bestseller: Boolean(course.bestseller),
          fullDescription: course.fullDescription || '',
        });
        setLearningObjectives(
          course.learningObjectives.length > 0 ? course.learningObjectives : [''],
        );
        setSections(
          course.sections.length > 0
            ? conPorcentajesSugeridos(
                course.sections.map((section) => ({
                  ...section,
                  lessonsCount: Number(section.lessonsCount) || 0,
                  porcentaje: Number(section.porcentaje ?? 0),
                })),
              )
            : [
                {
                  id: '1',
                  title: '',
                  lessonsCount: 0,
                  duration: '',
                  porcentaje: 100,
                },
              ],
        );

        // El contenido normalizado incluye los ids reales de las secciones,
        // necesarios para conservar sus lecciones al guardar.
        try {
          const content = await courseContentService.getContenidoCurso(courseId);
          if (cancelled) return;

          const objectives = content.objetivos
            .map((objetivo) => objetivo.descripcion)
            .filter((objective) => objective.trim() !== '');
          if (objectives.length > 0) setLearningObjectives(objectives);

          if (content.secciones.length > 0) {
            setSections(
              conPorcentajesSugeridos(
                content.secciones.map((section) => ({
                  id: section.id,
                  title: section.titulo,
                  lessonsCount: section.lecciones.length,
                  duration: section.duracion || '',
                  porcentaje: Number(section.porcentaje ?? 0),
                })),
              ),
            );
          }
        } catch {
          // Si el contenido no está disponible se conservan los datos del curso.
        }
      } finally {
        if (!cancelled) setLoadingCourse(false);
      }
    };

    loadCourse();

    return () => {
      cancelled = true;
    };
  }, [courseId, user]);

  // Vuelve a intentar cargar la vista previa al cambiar de imagen.
  useEffect(() => {
    setThumbnailError(false);
  }, [formData.thumbnail]);

  // Si la portada actual es un recurso subido, marca su selección.
  useEffect(() => {
    if (!formData.thumbnail) return;

    const match = imageResources.find(
      (resource) => resource.url === formData.thumbnail,
    );
    if (match) {
      setSelectedThumbnailId(match.id);
      setUseExistingThumbnail(true);
    }
  }, [imageResources, formData.thumbnail]);

  const categories = [
    'Desarrollo Web',
    'Data Science',
    'Diseño',
    'DevOps',
    'Herramientas',
    'Marketing',
    'Negocios',
    'Fotografía',
    'Música',
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleObjectiveChange = (index: number, value: string) => {
    const newObjectives = [...learningObjectives];
    newObjectives[index] = value;
    setLearningObjectives(newObjectives);
  };

  const addObjective = () => {
    setLearningObjectives([...learningObjectives, '']);
  };

  const removeObjective = (index: number) => {
    if (learningObjectives.length > 1) {
      setLearningObjectives(learningObjectives.filter((_, i) => i !== index));
    }
  };

  const handleSectionChange = (index: number, field: keyof CourseSection, value: string | number) => {
    const newSections = [...sections];
    newSections[index] = { ...newSections[index], [field]: value };
    setSections(newSections);
  };

  const addSection = () => {
    setSections(
      distribuirSecciones([
        ...sections,
        {
          id: Date.now().toString(),
          title: '',
          lessonsCount: 0,
          duration: '',
          porcentaje: 0,
        },
      ]),
    );
  };

  const removeSection = (index: number) => {
    if (sections.length > 1) {
      setSections(
        distribuirSecciones(sections.filter((_, i) => i !== index)),
      );
    }
  };

  const selectImageResource = (resource: Resource) => {
    setSelectedThumbnailId(resource.id);
    setFormData((current) => ({ ...current, thumbnail: resource.url }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!formData.title || !formData.description || !formData.instructor) {
      setError('Por favor, completa los campos obligatorios');
      return;
    }

    if (!formData.price || isNaN(parseFloat(formData.price))) {
      setError('Por favor, ingresa un precio válido');
      return;
    }

    const validObjectives = learningObjectives.filter((obj) => obj.trim() !== '');
    if (validObjectives.length === 0) {
      setError('Por favor, agrega al menos un objetivo de aprendizaje');
      return;
    }

    const validSections = sections.filter((sec) => sec.title.trim() !== '');
    if (validSections.length === 0) {
      setError('Por favor, agrega al menos una sección al curso');
      return;
    }

    const porcentajesValidos = validSections.every((section) => {
      const porcentaje = Number(section.porcentaje ?? 0);
      return (
        Number.isFinite(porcentaje) && porcentaje >= 0 && porcentaje <= 100
      );
    });
    if (!porcentajesValidos) {
      setError('Cada sección debe tener un porcentaje entre 0 y 100.');
      return;
    }

    if (!porcentajesCompletos(validSections)) {
      setError(
        `Los porcentajes de las secciones deben sumar 100%. Actualmente suman ${sumaPorcentajes(validSections)}%.`,
      );
      return;
    }

    if (isEditing && courseId) {
      try {
        const updated = await courseService.updateCourse(courseId, {
          title: formData.title,
          description: formData.description,
          instructor: formData.instructor,
          instructorId: originalInstructorId,
          thumbnail: formData.thumbnail,
          price: parseFloat(formData.price),
          duration: formData.duration,
          lecturesCount: parseInt(formData.lecturesCount) || 0,
          category: formData.category,
          level: formData.level,
          language: formData.language,
          bestseller: formData.bestseller,
          fullDescription: formData.fullDescription,
        });

        if (!updated) {
          throw new Error('No se encontró el curso que quieres editar.');
        }

        // Conserva las lecciones de las secciones existentes y elimina las
        // que se hayan quitado del formulario.
        await courseContentService.actualizarContenido(
          courseId,
          validObjectives,
          validSections.map((section, index) => ({
            id: section.id,
            titulo: section.title,
            duracion: section.duration,
            orden: index,
            porcentaje: Number(section.porcentaje ?? 0),
          })),
        );

        // Refresca la caché para que las tarjetas y una nueva edición
        // muestren las secciones y lecciones actualizadas. Un fallo aquí no
        // invalida el guardado que ya se completó.
        try {
          await courseService.refreshFromApi();
        } catch {
          // La edición ya se guardó; se conserva la caché anterior.
        }

        navigate(getBackPath());
      } catch (updateError) {
        setError(
          updateError instanceof Error
            ? `No se pudo actualizar el curso: ${updateError.message}`
            : 'No se pudo actualizar el curso.',
        );
      }
      return;
    }

    const newCourse: Omit<Course, 'id'> = {
      ...formData,
      price: parseFloat(formData.price),
      lecturesCount: parseInt(formData.lecturesCount) || 0,
      rating: 0,
      reviewsCount: 0,
      studentsCount: 0,
      learningObjectives: validObjectives,
      sections: validSections,
    };

    let createdCourse: Course;
    try {
      createdCourse = await courseService.createCourse(newCourse);
    } catch (createError) {
      setError(
        createError instanceof Error
          ? `No se pudo crear el curso: ${createError.message}`
          : 'No se pudo crear el curso.',
      );
      return;
    }

    try {
      // Persiste objetivos y secciones en las tablas normalizadas.
      await courseContentService.crearContenidoInicial(
        createdCourse.id,
        validObjectives,
        validSections.map((section, index) => ({
          titulo: section.title,
          duracion: section.duration,
          orden: index,
          porcentaje: Number(section.porcentaje ?? 0),
        })),
      );
      navigate(getBackPath());
    } catch (contentError) {
      setError(
        contentError instanceof Error
          ? `El curso se creó, pero no se pudo guardar su contenido: ${contentError.message}`
          : 'El curso se creó, pero no se pudo guardar su contenido.',
      );
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate(getBackPath())}
        sx={{ mb: 3 }}
      >
        Volver al Panel
      </Button>

      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 4 }}>
        {isEditing ? 'Editar Curso' : 'Crear Nuevo Curso'}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loadingCourse && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Cargando los datos del curso...
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Paper elevation={2} sx={{ p: 4, mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
            Información Básica
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <TextField
              fullWidth
              label="Título del curso *"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              helperText="Ej: Desarrollo Web Completo 2024: De Cero a Experto"
            />
            <TextField
              fullWidth
              label="Descripción corta *"
              name="description"
              value={formData.description}
              onChange={handleChange}
              multiline
              rows={2}
              required
              helperText="Descripción breve que aparece en la tarjeta del curso"
            />
            <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
              <TextField
                fullWidth
                label="Instructor *"
                name="instructor"
                value={formData.instructor}
                onChange={handleChange}
                required
                disabled={isEditing}
                helperText={
                  isEditing
                    ? 'El instructor dueño del curso no se puede cambiar aquí.'
                    : undefined
                }
              />
              <FormControl fullWidth>
                <InputLabel>Categoría *</InputLabel>
                <Select
                  name="category"
                  value={formData.category}
                  label="Categoría *"
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  required
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat} value={cat}>
                      {cat}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
              <FormControl fullWidth>
                <InputLabel>Nivel *</InputLabel>
                <Select
                  name="level"
                  value={formData.level}
                  label="Nivel *"
                  onChange={(e) => setFormData({ ...formData, level: e.target.value as any })}
                >
                  <MenuItem value="Beginner">Principiante</MenuItem>
                  <MenuItem value="Intermediate">Intermedio</MenuItem>
                  <MenuItem value="Advanced">Avanzado</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Idioma"
                name="language"
                value={formData.language}
                onChange={handleChange}
              />
            </Box>

            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ mb: 2, fontWeight: 500 }}>
                Imagen de Portada:
              </Typography>
              <RadioGroup
                value={useExistingThumbnail ? 'existing' : 'url'}
                onChange={(e) => setUseExistingThumbnail(e.target.value === 'existing')}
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
                  value="url"
                  control={<Radio />}
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Image fontSize="small" />
                      <span>Ingresar URL de imagen</span>
                    </Box>
                  }
                />
              </RadioGroup>
            </Box>

            {useExistingThumbnail ? (
              <Box sx={{ mt: 2 }}>
                <FormControl fullWidth>
                  <InputLabel>Seleccionar Imagen</InputLabel>
                  <Select
                    value={selectedThumbnailId}
                    label="Seleccionar Imagen"
                    onChange={(e) => {
                      const resource = imageResources.find(
                        (item) => item.id === e.target.value,
                      );
                      if (resource) selectImageResource(resource);
                    }}
                  >
                    {imageResources.map((resource) => (
                      <MenuItem key={resource.id} value={resource.id}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Image fontSize="small" />
                          <span>{resource.title}</span>
                          <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                            ({resource.fileSize})
                          </Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {imageResources.length > 0 && (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: {
                        xs: 'repeat(2, minmax(0, 1fr))',
                        sm: 'repeat(3, minmax(0, 1fr))',
                        md: 'repeat(4, minmax(0, 1fr))',
                      },
                      gap: 2,
                      mt: 2,
                    }}
                  >
                    {imageResources.map((resource) => {
                      const selected = selectedThumbnailId === resource.id;
                      return (
                        <Box
                          key={resource.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => selectImageResource(resource)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              selectImageResource(resource);
                            }
                          }}
                          sx={{
                            cursor: 'pointer',
                            borderRadius: 1,
                            overflow: 'hidden',
                            border: selected
                              ? '2px solid #00FF00'
                              : '1px solid #333',
                            backgroundColor: selected ? '#0f2a0f' : '#141414',
                            '&:hover': { borderColor: '#00FF66' },
                          }}
                        >
                          <Box
                            component="img"
                            src={resource.url}
                            alt={resource.title}
                            sx={{
                              width: '100%',
                              height: 90,
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{
                              display: 'block',
                              px: 1,
                              py: 0.75,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={resource.title}
                          >
                            {resource.title}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                )}

                {imageResources.length === 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      No hay imágenes subidas
                    </Alert>
                    <Button
                      variant="outlined"
                      startIcon={<FolderOpen />}
                      onClick={() => navigate('/admin/resources')}
                      fullWidth
                    >
                      Ir a Gestión de Recursos
                    </Button>
                  </Box>
                )}
              </Box>
            ) : (
              <TextField
                fullWidth
                label="URL del thumbnail"
                name="thumbnail"
                value={formData.thumbnail}
                onChange={handleChange}
                sx={{ mt: 2 }}
                placeholder="https://ejemplo.com/imagen-curso.jpg"
                helperText="URL de la imagen de portada del curso"
              />
            )}

            {formData.thumbnail && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                  Vista previa:
                </Typography>
                {thumbnailError ? (
                  <Alert severity="warning">
                    No se pudo cargar la imagen seleccionada. Revisa la URL o
                    elige otra imagen.
                  </Alert>
                ) : (
                  <Box
                    component="img"
                    src={formData.thumbnail}
                    alt="Vista previa"
                    sx={{
                      width: '100%',
                      maxWidth: 400,
                      height: 225,
                      objectFit: 'cover',
                      borderRadius: 1,
                      border: '1px solid #e2e8f0',
                    }}
                    onError={() => setThumbnailError(true)}
                  />
                )}
              </Box>
            )}
          </Box>
        </Paper>

        <Paper elevation={2} sx={{ p: 4, mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
            Detalles del Curso
          </Typography>
          <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
            <TextField
              fullWidth
              label="Precio ($) *"
              name="price"
              type="number"
              value={formData.price}
              onChange={handleChange}
              required
              slotProps={{ htmlInput: { step: '0.01', min: '0' } }}
            />
            <TextField
              fullWidth
              label="Duración total *"
              name="duration"
              value={formData.duration}
              onChange={handleChange}
              required
              helperText="Ej: 42h total"
            />
            <TextField
              fullWidth
              label="Número de lecciones *"
              name="lecturesCount"
              type="number"
              value={formData.lecturesCount}
              onChange={handleChange}
              required
              slotProps={{ htmlInput: { min: '0' } }}
            />
          </Box>
        </Paper>

        <Paper elevation={2} sx={{ p: 4, mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
            Lo que aprenderán los estudiantes
          </Typography>
          {learningObjectives.map((objective, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                fullWidth
                label={`Objetivo ${index + 1}`}
                value={objective}
                onChange={(e) => handleObjectiveChange(index, e.target.value)}
                placeholder="Ej: Desarrollar aplicaciones web modernas"
              />
              {learningObjectives.length > 1 && (
                <IconButton onClick={() => removeObjective(index)} color="error">
                  <Delete />
                </IconButton>
              )}
            </Box>
          ))}
          <Button
            startIcon={<Add />}
            onClick={addObjective}
            variant="outlined"
            sx={{ mt: 2 }}
          >
            Agregar Objetivo
          </Button>
        </Paper>

        <Paper elevation={2} sx={{ p: 4, mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
            Contenido del Curso
          </Typography>
          <Alert
            severity={porcentajesCompletos(sections) ? 'success' : 'warning'}
            sx={{ mb: 2 }}
          >
            Ponderación del curso: <strong>{sumaPorcentajes(sections)}%</strong>{' '}
            de 100%.
            {!porcentajesCompletos(sections) &&
              ' Ajusta los porcentajes de las secciones para que sumen 100%.'}
          </Alert>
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
            <Typography variant="body2" color="text.secondary">
              El porcentaje de cada sección define cuánto aporta al progreso del
              curso. Las lecciones se ponderan dentro de cada sección.
            </Typography>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setSections(distribuirSecciones(sections))}
            >
              Distribuir equitativamente
            </Button>
          </Box>
          {sections.map((section, index) => (
            <Card key={section.id} sx={{ mb: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' }, alignItems: 'center' }}>
                  <TextField
                    fullWidth
                    label={`Sección ${index + 1}`}
                    value={section.title}
                    onChange={(e) => handleSectionChange(index, 'title', e.target.value)}
                    placeholder="Ej: Introducción y fundamentos"
                  />
                  <TextField
                    fullWidth
                    label="Lecciones"
                    type="number"
                    value={section.lessonsCount}
                    onChange={(e) => handleSectionChange(index, 'lessonsCount', parseInt(e.target.value) || 0)}
                    slotProps={{ htmlInput: { min: '0' } }}
                  />
                  <TextField
                    fullWidth
                    label="% del curso"
                    type="number"
                    value={section.porcentaje ?? 0}
                    onChange={(e) =>
                      handleSectionChange(
                        index,
                        'porcentaje',
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    slotProps={{
                      htmlInput: { min: '0', max: '100', step: '0.01' },
                    }}
                    sx={{ maxWidth: { xs: '100%', md: 160 } }}
                  />
                  <TextField
                    fullWidth
                    label="Duración"
                    value={section.duration}
                    onChange={(e) => handleSectionChange(index, 'duration', e.target.value)}
                    placeholder="Ej: 45min"
                  />
                  {sections.length > 1 && (
                    <IconButton onClick={() => removeSection(index)} color="error">
                      <Delete />
                    </IconButton>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))}
          <Button
            startIcon={<Add />}
            onClick={addSection}
            variant="outlined"
            sx={{ mt: 2 }}
          >
            Agregar Sección
          </Button>
        </Paper>

        <Paper elevation={2} sx={{ p: 4, mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
            Descripción Completa
          </Typography>
          <TextField
            fullWidth
            label="Descripción detallada del curso"
            name="fullDescription"
            value={formData.fullDescription}
            onChange={handleChange}
            multiline
            rows={6}
            helperText="Descripción extensa que aparece en la página de detalle del curso"
          />
        </Paper>

        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button
            variant="outlined"
            onClick={() => navigate(getBackPath())}
            size="large"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loadingCourse}
            sx={{ py: 1.5, px: 4 }}
          >
            {isEditing ? 'Guardar Cambios' : 'Crear Curso'}
          </Button>
        </Box>
      </form>
    </Container>
  );
};

export default CreateCourse;
