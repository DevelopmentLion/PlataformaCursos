import React from 'react';
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  CardMedia,
  Button,
  IconButton,
  Divider,
  Paper,
  Chip,
} from '@mui/material';
import { Delete, ShoppingCart } from '@mui/icons-material';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { inscripcionService } from '../services/inscripcionService';
import { getDashboardPath } from '../utils/authRoutes';
import { useNavigate } from 'react-router-dom';

const Cart: React.FC = () => {
  const { cart, removeFromCart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/cart' } } });
      return;
    }

    try {
      for (const item of cart) {
        if (!inscripcionService.estaInscrito(user.id, item.id)) {
          await inscripcionService.inscribir(user.id, item.id);
        }
      }

      clearCart();
      alert('¡Inscripción completada! Los cursos ya están disponibles en tu panel.');
      navigate(getDashboardPath(user.role));
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'No se pudo completar la inscripción. Intenta de nuevo.',
      );
    }
  };

  if (cart.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Paper elevation={2} sx={{ p: 8, textAlign: 'center' }}>
          <ShoppingCart sx={{ fontSize: 80, color: '#cbd5e1', mb: 3 }} />
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
            Tu carrito está vacío
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            No tienes cursos en tu carrito. ¡Explora nuestro catálogo!
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/')}
            sx={{ py: 1.5, px: 4 }}
          >
            Explorar cursos
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 4 }}>
        Mi Carrito ({cart.length} {cart.length === 1 ? 'curso' : 'cursos'})
      </Typography>

      <Box sx={{ display: 'flex', gap: 4, flexDirection: { xs: 'column', lg: 'row' } }}>
        {/* Lista de items del carrito */}
        <Box sx={{ flex: 2 }}>
          {cart.map((item) => (
            <Card key={item.id} sx={{ mb: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
                  <CardMedia
                    component="img"
                    sx={{ width: { xs: '100%', md: 200 }, height: 120, objectFit: 'cover', borderRadius: 1 }}
                    image={item.thumbnail}
                    alt={item.title}
                  />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      {item.instructor}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        {item.duration}
                      </Typography>
                      <Chip label={item.level} size="small" />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>
                        ${item.price}
                      </Typography>
                      <IconButton onClick={() => removeFromCart(item.id)} color="error">
                        <Delete />
                      </IconButton>
                    </Box>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>

        {/* Resumen del pedido */}
        <Box sx={{ flex: 1 }}>
          <Paper elevation={2} sx={{ p: 4, position: 'sticky', top: 100 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
              Resumen del pedido
            </Typography>

            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body1">Subtotal</Typography>
                <Typography variant="body1">${cartTotal.toFixed(2)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body1">Descuento</Typography>
                <Typography variant="body1" color="success.main">
                  -$0.00
                </Typography>
              </Box>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Total
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>
                  ${cartTotal.toFixed(2)}
                </Typography>
              </Box>
            </Box>

            <Button
              variant="contained"
              fullWidth
              size="large"
              onClick={handleCheckout}
              sx={{ py: 1.5, mb: 2 }}
            >
              Proceder al pago
            </Button>

            <Button
              variant="outlined"
              fullWidth
              onClick={() => navigate('/')}
              sx={{ mb: 2 }}
            >
              Continuar comprando
            </Button>

            <Button
              variant="text"
              fullWidth
              color="error"
              onClick={clearCart}
            >
              Vaciar carrito
            </Button>
          </Paper>
        </Box>
      </Box>
    </Container>
  );
};

export default Cart;
