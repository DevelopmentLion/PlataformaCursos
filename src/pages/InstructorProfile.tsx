import React, { useState } from 'react';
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
} from '@mui/material';
import { Edit, Save, ArrowBack, School, Work, Language, LocationOn, Link, Phone } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const InstructorProfile: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    bio: user?.bio || '',
    academicTitle: '',
    specialization: '',
    institution: '',
    degree: '',
    experience: '',
    linkedin: '',
    website: '',
    phone: '',
    location: '',
    languages: '',
  });

  const handleSave = () => {
    setIsEditing(false);
    // Aquí guardarías los datos en el contexto o localStorage
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      email: user?.email || '',
      bio: user?.bio || '',
      academicTitle: '',
      specialization: '',
      institution: '',
      degree: '',
      experience: '',
      linkedin: '',
      website: '',
      phone: '',
      location: '',
      languages: '',
    });
  };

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

      <Paper elevation={2} sx={{ p: 4, mb: 4, backgroundColor: '#1A1A1A', border: '1px solid #333' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, mb: 4 }}>
          <Avatar
            src={user?.avatar}
            sx={{ width: 120, height: 120, border: '3px solid #00FF00' }}
          >
            {user?.firstName.charAt(0)}{user?.lastName.charAt(0)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#FFFFFF', mb: 1 }}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {user?.email}
            </Typography>
            <Chip icon={<School />} label={`${user?.coursesCount || 0} Cursos`} size="small" sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold' }} />
            <Chip icon={<Work />} label={`${user?.studentsCount || 0} Estudiantes`} size="small" sx={{ backgroundColor: '#00E5FF', color: '#000000', fontWeight: 'bold' }} />
          </Box>
          {!isEditing && (
            <Button
              variant="contained"
              startIcon={<Edit />}
              onClick={() => setIsEditing(true)}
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
                <Button onClick={handleCancel} variant="outlined" sx={{ borderColor: '#333', color: '#FFFFFF' }}>
                  Cancelar
                </Button>
                <Button onClick={handleSave} variant="contained" startIcon={<Save />} sx={{ backgroundColor: '#00FF00', color: '#000000', fontWeight: 'bold' }}>
                  Guardar Cambios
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
