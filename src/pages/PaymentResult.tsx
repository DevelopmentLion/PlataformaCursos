import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineRounded';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { inscripcionService } from '../services/inscripcionService';
import { paymentService } from '../services/paymentService';
import type { PaymentOrder, PaymentOrderStatus } from '../types/payment';
import { getDashboardPath } from '../utils/authRoutes';

const FINAL_STATUSES: PaymentOrderStatus[] = [
  'approved',
  'rejected',
  'cancelled',
  'refunded',
  'charged_back',
];

type StatusColor = 'success' | 'warning' | 'error' | 'info' | 'default';

interface StatusInfo {
  title: string;
  message: string;
  color: StatusColor;
  icon: typeof CheckCircleIcon;
}

const STATUS_INFO: Record<PaymentOrderStatus, StatusInfo> = {
  approved: {
    title: 'Pago aprobado',
    message:
      'Tu pago se confirmó y los cursos ya están disponibles en tu panel.',
    color: 'success',
    icon: CheckCircleIcon,
  },
  in_process: {
    title: 'Confirmando tu pago',
    message:
      'Mercado Pago está procesando el pago. Esta página se actualizará automáticamente.',
    color: 'warning',
    icon: ScheduleIcon,
  },
  pending: {
    title: 'Pago pendiente',
    message:
      'Todavía no recibimos la confirmación. Si ya pagaste, espera unos segundos.',
    color: 'warning',
    icon: ScheduleIcon,
  },
  rejected: {
    title: 'Pago rechazado',
    message:
      'No se pudo completar el pago. Puedes intentarlo de nuevo con otro medio.',
    color: 'error',
    icon: ErrorOutlineIcon,
  },
  cancelled: {
    title: 'Pago cancelado',
    message: 'La compra fue cancelada y no se realizó ningún cargo.',
    color: 'default',
    icon: ErrorOutlineIcon,
  },
  refunded: {
    title: 'Pago reembolsado',
    message:
      'Mercado Pago reportó un reembolso. Si tienes dudas, contacta a soporte.',
    color: 'info',
    icon: ErrorOutlineIcon,
  },
  charged_back: {
    title: 'Pago revertido',
    message:
      'El pago fue revertido por un contracargo. Contacta a soporte si crees que es un error.',
    color: 'error',
    icon: ErrorOutlineIcon,
  },
};

const STATUS_LABELS: Record<PaymentOrderStatus, string> = {
  approved: 'Aprobado',
  in_process: 'En proceso',
  pending: 'Pendiente',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
  charged_back: 'Contracargo',
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  oxxo: 'OXXO',
  paycash: '7-Eleven / Paycash',
  visa: 'Visa',
  master: 'Mastercard',
  amex: 'American Express',
  debvisa: 'Visa débito',
  debmaster: 'Mastercard débito',
  banamex: 'Banamex',
  bancomer: 'BBVA Bancomer',
};

const formatAmount = (amountCents: number, currency: string): string =>
  `${(amountCents / 100).toFixed(2)} ${currency || 'MXN'}`;

const PaymentResult: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { clearCart } = useCart();

  const orderId = (searchParams.get('order') ?? '').trim();
  const brandStatus = (searchParams.get('status') ?? '').trim().toLowerCase();

  const [order, setOrder] = useState<PaymentOrder | null>(null);
  const [error, setError] = useState('');
  const clearedRef = useRef(false);

  useEffect(() => {
    if (!orderId) {
      setError('No se recibió el identificador de la orden.');
      return;
    }
    if (!paymentService.isEnabled()) {
      setError('El pago en línea no está disponible en este modo.');
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async (attempt: number) => {
      try {
        const data = await paymentService.getOrder(orderId);
        if (cancelled) return;

        setOrder(data);
        setError('');

        // Se consulta cada 4 s mientras Mercado Pago confirma el pago.
        if (!FINAL_STATUSES.includes(data.status) && attempt < 15) {
          timer = setTimeout(() => {
            void load(attempt + 1);
          }, 4000);
        }
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'No se pudo consultar el estado del pago.',
        );
      }
    };

    void load(0);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderId]);

  // Solo se vacía el carrito cuando el backend confirma el pago.
  useEffect(() => {
    if (order?.status !== 'approved' || clearedRef.current) return;

    clearedRef.current = true;
    clearCart();
    if (user) {
      inscripcionService.refreshFromApi().catch(() => undefined);
    }
  }, [order, clearCart, user]);

  const fallbackStatus: PaymentOrderStatus =
    brandStatus === 'success'
      ? 'in_process'
      : brandStatus === 'failure'
      ? 'rejected'
      : 'pending';

  const currentStatus = order?.status ?? fallbackStatus;
  const info = STATUS_INFO[currentStatus];
  const StatusIcon = info.icon;
  const statusColor: StatusColor = info.color;

  const hasVoucher = Boolean(order?.externalResourceUrl);
  const voucherMethod = order?.paymentMethodId
    ? PAYMENT_METHOD_LABELS[order.paymentMethodId] ?? order.paymentMethodId
    : '';
  const displayMessage =
    currentStatus === 'in_process' && hasVoucher
      ? 'Tu pago está pendiente de confirmación. Los cursos se habilitarán automáticamente cuando Mercado Pago lo apruebe.'
      : info.message;

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
        <StatusIcon
          sx={{
            fontSize: 72,
            mb: 2,
            color:
              statusColor === 'default'
                ? 'text.secondary'
                : `${statusColor}.main`,
          }}
        />
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
          {info.title}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {displayMessage}
        </Typography>

        {!order && !error && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              mb: 3,
            }}
          >
            <CircularProgress size={28} />
            <Typography variant="body2" color="text.secondary">
              Consultando el estado del pago...
            </Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 3, textAlign: 'left' }}>
            {error}
          </Alert>
        )}

        {order && (
          <Box sx={{ textAlign: 'left', mb: 3 }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 2,
                mb: 2,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Orden
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}
              >
                {order.id}
              </Typography>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {order.items.map((item) => (
              <Box
                key={item.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 2,
                  mb: 1,
                }}
              >
                <Typography variant="body2">{item.titulo}</Typography>
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  ${(item.unitAmountCents / 100).toFixed(2)}
                </Typography>
              </Box>
            ))}

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography sx={{ fontWeight: 'bold' }}>Total</Typography>
              <Typography sx={{ fontWeight: 'bold' }}>
                {formatAmount(order.amountCents, order.currency)}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
              <Chip
                size="small"
                label={STATUS_LABELS[order.status]}
                color={statusColor === 'default' ? 'default' : statusColor}
              />
            </Box>

            {order.externalResourceUrl &&
              (currentStatus === 'in_process' || currentStatus === 'pending') && (
                <Alert
                  severity="info"
                  icon={<ReceiptLongIcon />}
                  sx={{ mt: 3, textAlign: 'left' }}
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      href={order.externalResourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Abrir
                    </Button>
                  }
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                    {order.paymentTypeId === 'atm'
                      ? 'Referencia para pago en cajero'
                      : `Comprobante${
                          voucherMethod ? ` · ${voucherMethod}` : ''
                        }`}
                  </Typography>
                  <Typography variant="body2">
                    {order.paymentTypeId === 'atm'
                      ? 'Acude al cajero indicado y realiza el pago con tu referencia. Conserva el comprobante.'
                      : 'Presenta este comprobante en la tienda de conveniencia. Conserva tu ficha hasta que el pago se confirme.'}
                  </Typography>
                </Alert>
              )}
          </Box>
        )}

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2,
            justifyContent: 'center',
          }}
        >
          {currentStatus === 'approved' && user && (
            <Button
              variant="contained"
              onClick={() => navigate(getDashboardPath(user.role))}
            >
              Ir a mi panel
            </Button>
          )}

          {currentStatus === 'rejected' && (
            <Button
              variant="contained"
              onClick={() => navigate(order ? `/pago/${order.id}` : '/cart')}
            >
              Reintentar pago
            </Button>
          )}

          {currentStatus === 'cancelled' && (
            <Button variant="contained" onClick={() => navigate('/cart')}>
              Volver al carrito
            </Button>
          )}

          {(currentStatus === 'pending' || currentStatus === 'in_process') && (
            <Button variant="outlined" onClick={() => window.location.reload()}>
              Actualizar estado
            </Button>
          )}

          {currentStatus === 'approved' && !user && (
            <Button variant="contained" onClick={() => navigate('/login')}>
              Iniciar sesión
            </Button>
          )}

          <Button variant="outlined" onClick={() => navigate('/')}>
            Volver al inicio
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default PaymentResult;
