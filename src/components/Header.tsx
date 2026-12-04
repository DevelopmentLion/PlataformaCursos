import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box, IconButton, Avatar, Menu, MenuItem, Badge } from '@mui/material';
import { ShoppingCart, AccountCircle, AdminPanelSettings, School, Person, VerifiedUser } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getDashboardPath } from '../utils/authRoutes';

const Header: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, isSuperAdmin, isInstructor, isStudent } = useAuth();
  const { cartCount } = useCart();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
    navigate('/');
  };

  const dashboardLabel = isSuperAdmin
    ? 'Panel Super Admin'
    : isInstructor
    ? 'Panel Instructor'
    : 'Mi Dashboard';

  return (
    <AppBar position="static" sx={{ backgroundColor: '#0D0D0D', borderBottom: '2px solid #00FF00' }}>
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography
            variant="h6"
            component="div"
            sx={{ cursor: 'pointer', fontWeight: 'bold' }}
            onClick={() => navigate('/')}
          >
            EduNova
          </Typography>
          <Button
            color="inherit"
            size="small"
            startIcon={<VerifiedUser />}
            onClick={() => navigate('/verificar-certificado')}
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              color: '#00FF00',
              textTransform: 'none',
            }}
          >
            Verificar constancia
          </Button>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {isAuthenticated ? (
            <>
              <IconButton color="inherit" onClick={() => navigate('/cart')}>
                <Badge badgeContent={cartCount} color="error">
                  <ShoppingCart />
                </Badge>
              </IconButton>
              <IconButton
                color="inherit"
                onClick={handleMenuClick}
              >
                <Avatar
                  src={user?.avatar}
                  sx={{ width: 32, height: 32 }}
                >
                  {user?.firstName.charAt(0)}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
              >
                <MenuItem
                  onClick={() => {
                    handleMenuClose();
                    navigate(getDashboardPath(user?.role));
                  }}
                >
                  {isSuperAdmin && <AdminPanelSettings sx={{ mr: 1, fontSize: 18 }} />}
                  {isInstructor && <School sx={{ mr: 1, fontSize: 18 }} />}
                  {isStudent && <Person sx={{ mr: 1, fontSize: 18 }} />}
                  {dashboardLabel}
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                  Cerrar sesión
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button color="inherit" onClick={() => navigate('/login')}>
                Iniciar sesión
              </Button>
              <Button
                variant="outlined"
                color="inherit"
                sx={{ borderColor: 'white' }}
                onClick={() => navigate('/register')}
              >
                Registrarse
              </Button>
              <IconButton color="inherit" onClick={() => navigate('/cart')}>
                <Badge badgeContent={cartCount} color="error">
                  <ShoppingCart />
                </Badge>
              </IconButton>
              <IconButton color="inherit">
                <AccountCircle />
              </IconButton>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
