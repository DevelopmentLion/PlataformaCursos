import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Rating,
  TextField,
  Typography,
} from '@mui/material';
import { StarBorder } from '@mui/icons-material';
import { resenaService } from '../services/resenaService';
import { Resena } from '../types/resena';

interface CourseReviewProps {
  usuarioId: string;
  cursoId: string;
  /** Indica si la reseña es necesaria para completar el curso. */
  required?: boolean;
  /** Ajusta los colores para tarjetas oscuras. */
  dark?: boolean;
  onSaved?: (resena: Resena) => void;
}

const CourseReview: React.FC<CourseReviewProps> = ({
  usuarioId,
  cursoId,
  required = false,
  dark = false,
  onSaved,
}) => {
  const [resena, setResena] = React.useState<Resena | null>(null);
  const [rating, setRating] = React.useState<number>(0);
  const [hover, setHover] = React.useState<number>(-1);
  const [comentario, setComentario] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState('');

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSuccess('');

    resenaService
      .getByUsuarioYCurso(usuarioId, cursoId)
      .then((found) => {
        if (!active) return;
        setResena(found);
        setRating(found?.calificacion ?? 0);
        setComentario(found?.comentario ?? '');
      })
      .catch(() => {
        if (!active) return;
        setError('No se pudo cargar tu reseña.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [usuarioId, cursoId]);

  const handleSave = async () => {
    if (rating < 1 || rating > 5) {
      setError('Selecciona una calificación de 1 a 5 estrellas.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const guardada = await resenaService.guardar(
        usuarioId,
        cursoId,
        rating,
        comentario,
      );
      setResena(guardada);
      setRating(guardada.calificacion);
      setComentario(guardada.comentario ?? '');
      setSuccess(
        '¡Gracias! Tu reseña quedó registrada. Si ya completaste las lecciones, el curso se marcó como finalizado.',
      );
      onSaved?.(guardada);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'No se pudo guardar tu reseña.',
      );
    } finally {
      setSaving(false);
    }
  };

  const estrellasSeleccionadas = hover >= 0 ? hover : rating;
  const textColor = dark ? '#FFFFFF' : undefined;
  const secondaryColor = dark ? '#B0B0B0' : 'text.secondary';

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        border: '1px solid',
        borderColor: dark ? '#333' : 'divider',
        backgroundColor: dark ? '#111111' : 'grey.50',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
          mb: 1,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: textColor }}>
          Reseña del curso
        </Typography>
        {resena ? (
          <Chip
            label="Registrada"
            size="small"
            color="success"
            sx={{ fontWeight: 'bold' }}
          />
        ) : (
          required && (
            <Chip
              label="Requisito para finalizar"
              size="small"
              sx={{
                backgroundColor: '#FFC107',
                color: '#000000',
                fontWeight: 'bold',
              }}
            />
          )
        )}
      </Box>

      <Typography variant="body2" sx={{ color: secondaryColor, mb: 1 }}>
        {resena
          ? 'Puedes actualizar tu calificación y comentario cuando quieras.'
          : required
          ? 'Tu reseña es obligatoria para completar el curso al 100%.'
          : 'Cuéntanos qué te pareció este curso.'}
      </Typography>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
          mb: 2,
        }}
      >
        <Rating
          value={rating}
          onChange={(_, newValue) => {
            setRating(newValue ?? 0);
            setSuccess('');
          }}
          onChangeActive={(_, newHover) => setHover(newHover)}
          precision={1}
          emptyIcon={<StarBorder fontSize="inherit" />}
          sx={{ color: '#FFC107', fontSize: 32 }}
        />
        <Typography
          variant="body2"
          sx={{ color: secondaryColor, fontWeight: 600 }}
        >
          {estrellasSeleccionadas > 0
            ? `${estrellasSeleccionadas} de 5 estrellas`
            : 'Sin calificación'}
        </Typography>
      </Box>

      <TextField
        fullWidth
        multiline
        minRows={2}
        maxRows={4}
        size="small"
        label="Comentario (opcional)"
        value={comentario}
        onChange={(event) => {
          setComentario(event.target.value);
          setSuccess('');
        }}
        disabled={loading || saving}
        sx={{
          mb: 2,
          '& .MuiOutlinedInput-root': {
            color: textColor,
            '& fieldset': { borderColor: dark ? '#444' : undefined },
          },
          '& .MuiInputLabel-root': { color: dark ? '#B0B0B0' : undefined },
        }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Button
        variant="contained"
        onClick={handleSave}
        disabled={loading || saving || rating < 1}
        sx={{
          backgroundColor: '#00FF00',
          color: '#000000',
          fontWeight: 'bold',
          '&:hover': { backgroundColor: '#00CC00' },
          '&.Mui-disabled': {
            backgroundColor: dark ? '#333' : undefined,
            color: dark ? '#777' : undefined,
          },
        }}
      >
        {saving
          ? 'Guardando...'
          : resena
          ? 'Actualizar reseña'
          : 'Enviar reseña'}
      </Button>
    </Box>
  );
};

export default CourseReview;
