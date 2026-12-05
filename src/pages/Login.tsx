import React, { useState } from 'react';
import { Container, Box, Typography, TextField, Button, Paper, Link, Alert, Divider } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/authRoutes';
import { User } from '../types/user';
import GoogleIcon from '../components/GoogleIcon';
import { isApiEnabled } from '../services/apiClient';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  /** Redirige al panel que corresponde según el rol del usuario autenticado */
  const navigateAfterLogin = (account: User) => {
    const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    const target = from && from !== '/login' ? from : getDashboardPath(account.role);
    navigate(target, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Por favor, completa todos los campos');
      return;
    }

    const account = await login(email, password);

    if (account) {
      navigateAfterLogin(account);
    } else {
      setError('Credenciales inválidas. Intenta con las credenciales mostradas arriba.');
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    const result = await loginWithGoogle();
    setGoogleLoading(false);
    if (result.ok && result.user) {
      navigateAfterLogin(result.user);
    } else {
      setError(result.error || 'No se pudo iniciar sesión con Google.');
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2, textAlign: 'center' }}>
          Iniciar sesión
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, textAlign: 'center' }}>
          Accede a tu cuenta para continuar aprendiendo
        </Typography>
        <Alert severity="info" sx={{ mb: 3 }}>
          {isApiEnabled() ? (
            <Typography variant="body2">
              <strong>Super Admin:</strong> felix@edunova.com / Leon2411
              <br />
              Las cuentas de docentes y alumnos se crean desde el panel de administración.
            </Typography>
          ) : (
            <Typography variant="body2">
              <strong>Super Admin:</strong> superadmin@plataforma.com / super123<br />
              <strong>Docente 1:</strong> docente1@plataforma.com / docente123<br />
              <strong>Docente 2:</strong> docente2@plataforma.com / docente123<br />
              <strong>Alumno 1:</strong> alumno1@plataforma.com / alumno123<br />
              <strong>Alumno 2:</strong> alumno2@plataforma.com / alumno123
            </Typography>
          )}
        </Alert>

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
          onClick={handleGoogleLogin}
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
          {googleLoading ? 'Abriendo Google…' : 'Continuar con Google'}
        </Button>

        <Divider sx={{ mb: 3 }}>
          <Typography variant="caption" color="text.secondary">
            o inicia sesión con tu correo
          </Typography>
        </Divider>

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
            required
            autoComplete="email"
          />
          <TextField
            fullWidth
            label="Contraseña"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
            required
            autoComplete="current-password"
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, mb: 3 }}>
            <Link
              component="button"
              variant="body2"
              onClick={(e) => {
                e.preventDefault();
                // Aquí iría la lógica de recuperación de contraseña
              }}
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </Box>

          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            sx={{ py: 1.5, mb: 3 }}
          >
            Iniciar sesión
          </Button>
        </form>

        <Button
          fullWidth
          variant="outlined"
          size="large"
          sx={{ mb: 3 }}
          onClick={() => navigate('/register')}
        >
          Crear una cuenta
        </Button>

        <Box sx={{ textAlign: 'center', mt: 3 }}>
          <Typography variant="body2" color="text.secondary">
            Al continuar, aceptas nuestros{' '}
            <Link href="#" underline="hover">
              Términos de uso
            </Link>{' '}
            y{' '}
            <Link href="#" underline="hover">
              Política de privacidad
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
};

export default Login;
