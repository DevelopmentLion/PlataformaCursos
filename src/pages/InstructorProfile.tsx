import React, { useEffect, useRef, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Avatar,
  Divider,
  Chip,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from '@mui/material';
import {
  Edit,
  Save,
  ArrowBack,
  School,
  Work,
  Language,
  LocationOn,
  Link,
  Phone,
  PhotoCamera,
  Casino,
  Check,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User } from '../types/user';

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  bio: string;
  academicTitle: string;
  specialization: string;
  institution: string;
  degree: string;
  experience: string;
  linkedin: string;
  website: string;
  phone: string;
  location: string;
  languages: string;
}

const buildForm = (user: User | null): ProfileForm => ({
  firstName: user?.firstName || '',
  lastName: user?.lastName || '',
  email: user?.email || '',
  bio: user?.bio || '',
  academicTitle: user?.academicTitle || '',
  specialization: user?.specialization || '',
  institution: user?.institution || '',
  degree: user?.degree || '',
  experience: user?.experience || '',
  linkedin: user?.linkedin || '',
  website: user?.website || '',
  phone: user?.phone || '',
  location: user?.location || '',
  languages: (user?.languages ?? []).join(', '),
});

/**
 * Lee la imagen elegida, la reduce a 256×256 como máximo y la convierte a
 * JPEG en base64. Así el avatar pesa pocos KB y se puede guardar como URL
 * en el mismo campo `avatar` que ya usa el backend.
 */
const resizeImageToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen (JPG, PNG, etc.).'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('La imagen no debe superar los 5 MB.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const maxSize = 256;
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('No se pudo procesar la imagen.'));
        return;
      }

      context.drawImage(image, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };

    image.src = objectUrl;
  });

/** Estilos de DiceBear disponibles en el selector. */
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

const defaultDicebearSeed = (user: User | null): string =>
  `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
  user?.email ||
  'EDUNOVA';

const InstructorProfile: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<ProfileForm>(() => buildForm(user));
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [dicebearStyle, setDicebearStyle] = useState('adventurer');
  const [dicebearSeed, setDicebearSeed] = useState(() => defaultDicebearSeed(user));
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mantiene el formulario sincronizado cuando la sesión termina de cargar.
  useEffect(() => {
    if (!isEditing) {
      setFormData(buildForm(user));
      setAvatar(user?.avatar || '');
      setDicebearSeed(defaultDicebearSeed(user));
    }
  }, [user, isEditing]);

  const startEditing = () => {
    setFormData(buildForm(user));
    setAvatar(user?.avatar || '');
    setDicebearSeed(defaultDicebearSeed(user));
    setFeedback(null);
    setIsEditing(true);
  };

  const handlePhotoSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatar(dataUrl);
      setFeedback(null);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'No se pudo cargar la imagen.',
      });
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setFeedback(null);

    try {
      const languages = formData.languages
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      const updates: Partial<User> = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        bio: formData.bio.trim(),
        academicTitle: formData.academicTitle.trim(),
        specialization: formData.specialization.trim(),
        institution: formData.institution.trim(),
        degree: formData.degree.trim(),
        experience: formData.experience.trim(),
        linkedin: formData.linkedin.trim(),
        website: formData.website.trim(),
        phone: formData.phone.trim(),
        location: formData.location.trim(),
        languages,
      };

      if (avatar.trim()) updates.avatar = avatar.trim();

      const updated = await updateProfile(updates);
      if (!updated) throw new Error('No se pudo guardar el perfil.');

      setIsEditing(false);
      setFeedback({ type: 'success', message: 'Perfil actualizado correctamente.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'No se pudo guardar el perfil.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData(buildForm(user));
    setAvatar(user?.avatar || '');
    setFeedback(null);
  };

  const isUploadedPhoto = avatar.startsWith('data:');
  const initials = `${user?.firstName?.charAt(0) || ''}${user?.lastName?.charAt(0) || ''}`;

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate('/admin/instructor')}
        sx={{ mb: 3 }}
      >
        Volver al Panel
      </Button>

      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 4, color: '#00FF00' }}>
        Perfil del Instructor
      </Typography>

      {feedback && (
        <Alert
          severity={feedback.type}
          sx={{ mb: 3 }}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      <Paper elevation={2} sx={{ p: 4, mb: 4, backgroundColor: '#1A1A1A', border: '1px solid #333' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, mb: 4, flexWrap: 'wrap' }}>
          <Box sx={{ textAlign: 'center' }}>
            <Avatar
              src={avatar}
              sx={{ width: 120, height: 120, border: '3px solid #00FF00' }}
            >
              {initials}
            </Avatar>
            {isEditing && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handlePhotoSelected}
                />
                <Button
                  size="small"
                  startIcon={<PhotoCamera />}
                  onClick={() => fileInputRef.current?.click()}
                  sx={{ mt: 1.5, color: '#00FF00', fontWeight: 'bold' }}
                >
                  Subir foto
                </Button>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  JPG o PNG · se ajusta a 256×256
                </Typography>
              </>
            )}
          </Box>
          <Box sx={{ flex: 1, minWidth: 220 }}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#FFFFFF', mb: 1 }}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {user?.email}
            </Typography>
            <Chip icon={<School />} label={`${user?.coursesCount || 0} Cursos`} size="small" sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold', mr: 1 }} />
            <Chip icon={<Work />} label={`${user?.studentsCount || 0} Estudiantes`} size="small" sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }} />
          </Box>
          {!isEditing && (
            <Button
              variant="contained"
              startIcon={<Edit />}
              onClick={startEditing}
              sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold' }}
            >
              Editar Perfil
            </Button>
          )}
        </Box>

        <Divider sx={{ mb: 4, borderColor: '#333' }} />

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 3 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, color: '#00E5FF' }}>
              Información Personal
            </Typography>
            <TextField
              fullWidth
              label="Nombre"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Apellido"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Teléfono"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              slotProps={{
                input: {
                  startAdornment: <Phone fontSize="small" sx={{ color: '#00FF00' }} />,
                },
              }}
            />
            <TextField
              fullWidth
              label="Ubicación"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              slotProps={{
                input: {
                  startAdornment: <LocationOn fontSize="small" sx={{ color: '#00FF00' }} />,
                },
              }}
            />
          </Box>

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, color: '#00E5FF' }}>
              Información Académica
            </Typography>
            <TextField
              fullWidth
              label="Título Académico"
              value={formData.academicTitle}
              onChange={(e) => setFormData({ ...formData, academicTitle: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="Ej: PhD, Maestría, Licenciatura"
            />
            <TextField
              fullWidth
              label="Especialización"
              value={formData.specialization}
              onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="Ej: Desarrollo Web, Data Science"
            />
            <TextField
              fullWidth
              label="Institución"
              value={formData.institution}
              onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="Ej: Universidad Tecnológica"
            />
            <TextField
              fullWidth
              label="Grado Académico"
              value={formData.degree}
              onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="Ej: Ingeniero en Sistemas"
            />
            <TextField
              fullWidth
              label="Años de Experiencia"
              value={formData.experience}
              onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="Ej: 10 años"
            />
            <TextField
              fullWidth
              label="Idiomas (separados por coma)"
              value={formData.languages}
              onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="Ej: Español, Inglés, Francés"
              slotProps={{
                input: {
                  startAdornment: <Language fontSize="small" sx={{ color: '#00FF00' }} />,
                },
              }}
            />
          </Box>

          {isEditing && (
            <Box sx={{ gridColumn: '1 / -1' }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, color: '#00E5FF' }}>
                Foto de perfil
              </Typography>
              <TextField
                fullWidth
                label="O pega una URL de imagen"
                value={isUploadedPhoto ? '' : avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://ejemplo.com/mi-foto.jpg"
                helperText={
                  isUploadedPhoto
                    ? 'Imagen cargada desde tu equipo. Si pegas una URL, reemplazará la foto actual.'
                    : 'Puedes subir un archivo con el botón "Subir foto" o pegar un enlace.'
                }
                slotProps={{
                  input: {
                    startAdornment: <Link fontSize="small" sx={{ color: '#00FF00' }} />,
                  },
                }}
              />

              <Box
                sx={{
                  mt: 3,
                  p: 3,
                  borderRadius: 2,
                  border: '1px dashed #333',
                  backgroundColor: '#111',
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#00FF00', mb: 0.5 }}>
                  O genera un avatar con DiceBear
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Elige un estilo y una semilla; se guardará como URL ligera (sin subir archivos).
                </Typography>

                <Box
                  sx={{
                    display: 'flex',
                    gap: 3,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Avatar
                    src={buildDicebearUrl(dicebearStyle, dicebearSeed)}
                    sx={{ width: 96, height: 96, backgroundColor: '#222', border: '2px solid #00FF00' }}
                  />
                  <Box sx={{ flex: 1, minWidth: 240 }}>
                    <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                      <InputLabel id="dicebear-style-label">Estilo</InputLabel>
                      <Select
                        labelId="dicebear-style-label"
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
                        sx={{ borderColor: '#333', color: '#FFFFFF' }}
                      >
                        Aleatorio
                      </Button>
                    </Box>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2, flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    startIcon={<Check />}
                    onClick={() => setAvatar(buildDicebearUrl(dicebearStyle, dicebearSeed))}
                    sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }}
                  >
                    Usar este avatar
                  </Button>
                  {avatar === buildDicebearUrl(dicebearStyle, dicebearSeed) && (
                    <Chip
                      label="Avatar DiceBear seleccionado"
                      size="small"
                      sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }}
                    />
                  )}
                </Box>
              </Box>
            </Box>
          )}

          <Box sx={{ gridColumn: '1 / -1' }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, color: '#00E5FF' }}>
              Bio Profesional
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Biografía"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              disabled={!isEditing}
              placeholder="Describe tu experiencia y áreas de especialización..."
            />
          </Box>

          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, color: '#00E5FF' }}>
              Redes Sociales y Web
            </Typography>
            <TextField
              fullWidth
              label="LinkedIn"
              value={formData.linkedin}
              onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
              disabled={!isEditing}
              sx={{ mb: 2 }}
              placeholder="https://linkedin.com/in/tu-perfil"
              slotProps={{
                input: {
                  startAdornment: <Link fontSize="small" sx={{ color: '#00FF00' }} />,
                },
              }}
            />
            <TextField
              fullWidth
              label="Sitio Web"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              disabled={!isEditing}
              placeholder="https://tu-sitio.com"
            />
          </Box>

          <Box sx={{ gridColumn: '1 / -1' }}>
            {isEditing && (
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button onClick={handleCancel} variant="outlined" disabled={saving} sx={{ borderColor: '#333', color: '#FFFFFF' }}>
                  Cancelar
                </Button>
                <Button
                  onClick={handleSave}
                  variant="contained"
                  startIcon={saving ? <CircularProgress size={18} sx={{ color: '#000000' }} /> : <Save />}
                  disabled={saving}
                  sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold' }}
                >
                  {saving ? 'Guardando...' : 'Guardar Cambios'}
                </Button>
              </Box>
            )}
          </Box>
        </Box>
      </Paper>

      <Card sx={{ mt: 4, backgroundColor: '#1A1A1A', border: '1px solid #333' }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: '#00FF00' }}>
            Información Pública
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Tu información pública será visible en los cursos que impartes. Asegúrate de mantenerla actualizada para atraer más estudiantes.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Chip label="Título académico" variant="outlined" sx={{ borderColor: '#333', color: '#B0B0B0' }} />
            <Chip label="Especialización" variant="outlined" sx={{ borderColor: '#333', color: '#B0B0B0' }} />
            <Chip label="Rating" variant="outlined" sx={{ borderColor: '#333', color: '#B0B0B0' }} />
            <Chip label="Certificaciones" variant="outlined" sx={{ borderColor: '#333', color: '#B0B0B0' }} />
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default InstructorProfile;
