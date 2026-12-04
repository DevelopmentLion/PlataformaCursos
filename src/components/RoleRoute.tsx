import React from 'react';
import { Box, CircularProgress } from '@mui/material';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/authRoutes';
import { UserRole } from '../types/user';

interface RoleRouteProps {
  /** Roles que pueden acceder a la ruta envuelta. */
  allowed: UserRole[];
  children: React.ReactElement;
}

/** Pantalla breve mientras se restaura la sesión desde localStorage. */
const AuthLoading: React.FC = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress color="primary" />
  </Box>
);

/**
 * Protege una ruta según la sesión y el rol del usuario.
 * - Sin sesión: redirige al login guardando la ruta de origen.
 * - Con rol no autorizado: redirige al panel que le corresponde.
 */
export const RoleRoute: React.FC<RoleRouteProps> = ({ allowed, children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoading />;

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!allowed.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return children;
};

/** Redirige a cada usuario al panel que corresponde a su rol. */
export const DashboardRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) return <AuthLoading />;
  if (!user) return <Navigate to="/login" replace />;

  return <Navigate to={getDashboardPath(user.role)} replace />;
};
