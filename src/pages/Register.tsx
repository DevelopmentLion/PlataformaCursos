import React, { useState } from 'react';
import { Container, Box, Typography, TextField, Button, Paper, Link, Alert, Checkbox, FormControlLabel, Divider } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/authRoutes';
import GoogleIcon from '../components/GoogleIcon';

const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register, loginWithGoogle } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.firstName || !formData.lastName || !formData.email || !formData.password) {
      setError('Por favor, completa todos los campos');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (formData.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (!termsAccepted) {
      setError('Debes aceptar los términos y condiciones');
      return;
    }

    const result = await register({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
    });

    if (!result.ok || !result.user) {
      setError(result.error || 'No se pudo crear la cuenta.');
      return;
    }

    navigate(getDashboardPath(result.user.role), { replace: true });
  };

  const handleGoogleRegister = async () => {
    setError('');
    setGoogleLoading(true);
    const result = await loginWithGoogle();
    setGoogleLoading(false);
    if (result.ok && result.user) {
      // Si el correo ya tenía cuenta, se respeta su rol (docente, alumno, etc.).
      navigate(getDashboardPath(result.user.role), { replace: true });
    } else {
      setError(result.error || 'No se pudo registrar con Google.');
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2, textAlign: 'center' }}>
          Crear cuenta
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4, textAlign: 'center' }}>
          Únete a nuestra plataforma y comienza a aprender hoy
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Inicio de sesión con Google */}
        <Button
          fullWidth
          variant="outlined"
          size="large"
          startIcon={<GoogleIcon size={20} />}
          disabled={googleLoading}
          onClick={handleGoogleRegister}
          sx={{
            py: 1.5,
            mb: 2,
            borderColor: '#444',
            color: '#FFFFFF',
            textTransform: 'none',
            fontSize: '1rem',
            backgroundColor: '#FFFFFF08',
            '&:hover': { borderColor: '#00E5FF', backgroundColor: '#FFFFFF12' },
          }}
        >
          {googleLoading ? 'Abriendo Google…' : 'Registrarse con Google'}
        </Button>

        <Divider sx={{ mb: 3 }}>
          <Typography variant="caption" color="text.secondary">
            o regístrate con tu correo
          </Typography>
        </Divider>

        <form onSubmit={handleSubmit}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              fullWidth
              label="Nombre"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              margin="normal"
              required
              autoComplete="given-name"
            />
            <TextField
              fullWidth
              label="Apellido"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              margin="normal"
              required
              autoComplete="family-name"
            />
          </Box>

          <TextField
            fullWidth
            label="Correo electrónico"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            margin="normal"
            required
            autoComplete="email"
          />

          <TextField
            fullWidth
            label="Contraseña"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            margin="normal"
            required
            autoComplete="new-password"
            helperText="Mínimo 6 caracteres"
          />

          <TextField
            fullWidth
            label="Confirmar contraseña"
            name="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={handleChange}
            margin="normal"
            required
            autoComplete="new-password"
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                required
              />
            }
            label={
              <Typography variant="body2">
                Acepto los{' '}
                <Link href="#" underline="hover">
                  Términos de uso
                </Link>{' '}
                y la{' '}
                <Link href="#" underline="hover">
                  Política de privacidad
                </Link>
              </Typography>
            }
            sx={{ mt: 2, mb: 3 }}
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            sx={{ py: 1.5, mb: 3 }}
          >
            Crear cuenta
          </Button>
        </form>

        <Button
          fullWidth
          variant="outlined"
          size="large"
          onClick={() => navigate('/login')}
        >
          Ya tengo una cuenta
        </Button>
      </Paper>
    </Container>
  );
};

export default Register;
