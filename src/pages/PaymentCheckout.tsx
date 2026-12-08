import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  Alert,
  Backdrop,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { Payment } from '@mercadopago/sdk-react';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineRounded';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { inscripcionService } from '../services/inscripcionService';
import { paymentService } from '../services/paymentService';
import { ensureMercadoPago } from '../lib/mercadopago';
import type {
  CheckoutConfig,
  PaymentOrder,
  PaymentOrderStatus,
} from '../types/payment';
import { getDashboardPath } from '../utils/authRoutes';

type PaymentBrickProps = React.ComponentProps<typeof Payment>;
type PaymentBrickCustomization = PaymentBrickProps['customization'];
type PaymentBrickSubmit = Parameters<PaymentBrickProps['onSubmit']>[0];
type PaymentBrickInitialization = PaymentBrickProps['initialization'];

/** El SDK entrega camelCase; el backend guarda snake_case. */
const PAYMENT_METHOD_MAP: Record<string, string> = {
  creditCard: 'credit_card',
  debitCard: 'debit_card',
  prepaidCard: 'prepaid_card',
  ticket: 'ticket',
  atm: 'atm',
  bank_transfer: 'bank_transfer',
  wallet_purchase: 'wallet_purchase',
  onboarding_credits: 'onboarding_credits',
};

/** La Cuenta de Mercado Pago y Meses sin Tarjeta redirigen a MP. */
const WALLET_METHODS = new Set(['wallet_purchase', 'onboarding_credits']);

const FAILED_STATUSES: PaymentOrderStatus[] = [
  'cancelled',
  'refunded',
  'charged_back',
];

const normalizePaymentMethod = (method: string): string =>
  PAYMENT_METHOD_MAP[method] ?? method;

const formatMoney = (amountCents: number, currency = 'MXN'): string => {
  const currencyCode = (currency || 'MXN').toUpperCase();
  try {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: currencyCode,
    }).format(amountCents / 100);
  } catch {
    return `$${(amountCents / 100).toFixed(2)} ${currencyCode}`;
  }
};

const FullPageLoader: React.FC<{ message?: string }> = ({ message }) => (
  <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
    <CircularProgress sx={{ mb: 2 }} />
    <Typography color="text.secondary">
      {message ?? 'Cargando la información del pago...'}
    </Typography>
  </Container>
);

/** Panel reutilizable para estados que no usan el Brick. */
const StatusPanel: React.FC<{
  icon: React.ReactNode;
  title: string;
  message: string;
  children?: React.ReactNode;
}> = ({ icon, title, message, children }) => (
  <Container maxWidth="sm" sx={{ py: { xs: 5, md: 8 } }}>
    <Paper elevation={3} sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
      <Box sx={{ mb: 2 }}>{icon}</Box>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {message}
      </Typography>
      {children}
    </Paper>
  </Container>
);

const PaymentCheckout: React.FC = () => {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const { clearCart } = useCart();

  const [order, setOrder] = useState<PaymentOrder | null>(null);
  const [config, setConfig] = useState<CheckoutConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [brickReady, setBrickReady] = useState(false);
  const [brickError, setBrickError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [mpReady, setMpReady] = useState(false);

  const approvedRef = useRef(false);

  // Carga la orden real y la configuración pública de Mercado Pago.
  useEffect(() => {
    let cancelled = false;

    if (!orderId) {
      setError('No se recibió el identificador de la orden.');
      setLoading(false);
      return undefined;
    }

    if (!paymentService.isEnabled()) {
      setError('El pago en línea no está disponible en este modo.');
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError('');

    const load = async () => {
      try {
        const loadedOrder = await paymentService.getOrder(orderId);
        if (cancelled) return;
        setOrder(loadedOrder);

        // El Brick solo se necesita mientras la orden se pueda pagar.
        if (
          loadedOrder.status === 'pending' ||
          loadedOrder.status === 'rejected'
        ) {
          const loadedConfig = await paymentService.getCheckoutConfig();
          if (cancelled) return;
          setConfig(loadedConfig);
        }

        setError('');
      } catch (loadError) {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'No se pudo cargar la orden de pago.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  // Inicializa el SDK una sola vez con la Public Key del backend.
  useEffect(() => {
    if (!config) return;
    try {
      ensureMercadoPago(config.publicKey);
      setMpReady(true);
    } catch (initError) {
      setError(
        initError instanceof Error
          ? initError.message
          : 'No se pudo inicializar Mercado Pago.',
      );
    }
  }, [config]);

  // Si la orden ya está aprobada, el carrito se vacía y se refrescan accesos.
  useEffect(() => {
    if (order?.status !== 'approved' || approvedRef.current) return;
    approvedRef.current = true;
    clearCart();
    if (user) {
      inscripcionService.refreshFromApi().catch(() => undefined);
    }
  }, [order, clearCart, user]);

  const initialization = useMemo<PaymentBrickInitialization | null>(() => {
    if (!order) return null;
    return {
      amount: order.amountCents / 100,
      ...(order.mpPreferenceId ? { preferenceId: order.mpPreferenceId } : {}),
      payer: {
        email: order.payerEmail || user?.email || '',
      },
    };
  }, [order, user]);

  const customization = useMemo<PaymentBrickCustomization | null>(() => {
    if (!config) return null;
    const methods = config.methods;

    return {
      paymentMethods: {
        ...(methods.creditCard?.length
          ? { creditCard: methods.creditCard }
          : {}),
        ...(methods.debitCard?.length ? { debitCard: methods.debitCard } : {}),
        ...(methods.prepaidCard?.length
          ? { prepaidCard: methods.prepaidCard }
          : {}),
        ...(methods.ticket?.length ? { ticket: methods.ticket } : {}),
        ...(methods.atm?.length ? { atm: methods.atm } : {}),
        mercadoPago: methods.mercadoPago?.length
          ? methods.mercadoPago
          : ['wallet_purchase'],
        minInstallments: config.minInstallments,
        maxInstallments: config.maxInstallments,
      } as PaymentBrickCustomization['paymentMethods'],
      visual: {
        style: {
          theme: 'dark',
          customVariables: {
            baseColor: '#1e3a8a',
            baseColorFirstVariant: '#1d4ed8',
            baseColorSecondVariant: '#172554',
            buttonTextColor: '#ffffff',
            inputBackgroundColor: '#1f1f1f',
            formBackgroundColor: '#141414',
            textPrimaryColor: '#ffffff',
            textSecondaryColor: '#b0b0b0',
            borderRadiusMedium: '8px',
          },
        },
      },
    };
  }, [config]);

  /**
   * Respaldo con Checkout Pro: crea una nueva orden/preferencia y redirige.
   * Sirve si el Brick no carga o el comprador prefiere otra experiencia.
   */
  const handleCheckoutPro = useCallback(async () => {
    if (!order) return;
    setSubmitError('');
    setProcessing(true);
    try {
      const preference = await paymentService.createCheckoutPreference(
        order.items.map((item) => item.cursoId),
      );
      window.location.assign(preference.initPoint);
    } catch (proError) {
      setProcessing(false);
      setSubmitError(
        proError instanceof Error
          ? proError.message
          : 'No se pudo abrir el pago con Mercado Pago.',
      );
    }
  }, [order]);

  const handleSubmit = useCallback(
    async (param: PaymentBrickSubmit) => {
      if (!order) return undefined;

      const selected = String(param.selectedPaymentMethod ?? '');
      const normalized = normalizePaymentMethod(selected);
      setSubmitError('');
      setBrickError('');

      // Cuenta de Mercado Pago / Meses sin Tarjeta: el Brick redirige a MP
      // usando la preferencia. No se procesa nada en el backend.
      if (WALLET_METHODS.has(selected) || WALLET_METHODS.has(normalized)) {
        return undefined;
      }

      setProcessing(true);
      try {
        const result = await paymentService.processPayment({
          orderId: order.id,
          selectedPaymentMethod: normalized,
          formData: param.formData,
        });

        // El estado real (aprobado, rechazado o pendiente) se muestra en la
        // pantalla de resultado, que consulta la orden al backend.
        navigate(
          `/pago/resultado?order=${encodeURIComponent(order.id)}`,
          { replace: true },
        );

        return result;
      } catch (submitFailure) {
        setSubmitError(
          submitFailure instanceof Error
            ? submitFailure.message
            : 'No se pudo procesar el pago. Intenta de nuevo.',
        );
        // Rechazar la promesa permite que el Brick reactive el formulario.
        throw submitFailure;
      } finally {
        setProcessing(false);
      }
    },
    [order, navigate],
  );

  if (authLoading) return <FullPageLoader message="Verificando tu sesión..." />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (loading) return <FullPageLoader />;

  if (error || !order) {
    return (
      <StatusPanel
        icon={<ErrorOutlineIcon sx={{ fontSize: 72, color: 'error.main' }} />}
        title="No se pudo cargar el pago"
        message={error || 'La orden no está disponible.'}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'center' }}
        >
          <Button variant="contained" onClick={() => window.location.reload()}>
            Reintentar
          </Button>
          <Button variant="outlined" onClick={() => navigate('/cart')}>
            Volver al carrito
          </Button>
          {order && (
            <Button
              variant="outlined"
              onClick={handleCheckoutPro}
              disabled={processing}
            >
              Pagar con Mercado Pago
            </Button>
          )}
        </Stack>
      </StatusPanel>
    );
  }

  if (!config && (order.status === 'pending' || order.status === 'rejected')) {
    return <FullPageLoader message="Cargando medios de pago..." />;
  }

  if (order.status === 'approved') {
    return (
      <StatusPanel
        icon={<CheckCircleIcon sx={{ fontSize: 72, color: 'success.main' }} />}
        title="Pago aprobado"
        message="Tu pago se confirmó y los cursos ya están disponibles en tu panel."
      >
        <Box sx={{ textAlign: 'left', mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Total pagado
            </Typography>
            <Typography sx={{ fontWeight: 'bold' }}>
              {formatMoney(order.amountCents, order.currency)}
            </Typography>
          </Box>
          {order.items.map((item) => (
            <Box
              key={item.id}
              sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 1 }}
            >
              <Typography variant="body2">{item.titulo}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                {formatMoney(item.unitAmountCents, order.currency)}
              </Typography>
            </Box>
          ))}
        </Box>
        <Button
          variant="contained"
          onClick={() => navigate(getDashboardPath(user.role))}
        >
          Ir a mi panel
        </Button>
      </StatusPanel>
    );
  }

  if (FAILED_STATUSES.includes(order.status)) {
    const isCancelled = order.status === 'cancelled';
    return (
      <StatusPanel
        icon={<ErrorOutlineIcon sx={{ fontSize: 72, color: 'error.main' }} />}
        title={isCancelled ? 'Pago cancelado' : 'Este pago ya no está disponible'}
        message={
          isCancelled
            ? 'La compra fue cancelada y no se realizó ningún cargo.'
            : 'La orden fue reembolsada o revertida. Puedes iniciar una compra nueva.'
        }
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'center' }}>
          <Button variant="contained" onClick={() => navigate('/cart')}>
            Volver al carrito
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate(getDashboardPath(user.role))}
          >
            Ir a mi panel
          </Button>
        </Stack>
      </StatusPanel>
    );
  }

  if (order.status === 'in_process') {
    const isAtm = order.paymentTypeId === 'atm';
    return (
      <StatusPanel
        icon={<ScheduleIcon sx={{ fontSize: 72, color: 'warning.main' }} />}
        title="Pago pendiente de confirmación"
        message={
          order.externalResourceUrl
            ? 'Tu pago fue generado. Aún no se ha confirmado, por eso los cursos se habilitarán hasta que Mercado Pago lo apruebe.'
            : 'Mercado Pago está procesando tu pago. Los cursos se habilitarán cuando se confirme.'
        }
      >
        {order.externalResourceUrl && (
          <Alert severity="info" sx={{ textAlign: 'left', mb: 3 }}>
            {isAtm
              ? 'Acude al cajero indicado con tu referencia para completar el pago. Conserva tu comprobante.'
              : 'Presenta el comprobante en la tienda de conveniencia indicada (OXXO, 7-Eleven, etc.). Conserva tu ficha hasta que el pago se confirme.'}
          </Alert>
        )}

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'center' }}
        >
          {order.externalResourceUrl && (
            <Button
              variant="contained"
              startIcon={<ReceiptLongIcon />}
              href={order.externalResourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver comprobante
            </Button>
          )}
          <Button
            variant="outlined"
            onClick={() =>
              navigate(`/pago/resultado?order=${encodeURIComponent(order.id)}`, {
                replace: true,
              })
            }
          >
            Ver estado del pago
          </Button>
        </Stack>
      </StatusPanel>
    );
  }

  const isRetry = order.status === 'rejected';
  const itemCount = order.items.reduce(
    (total, item) => total + (item.quantity || 1),
    0,
  );

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
          Finalizar compra
        </Typography>
        <Typography color="text.secondary">
          Pago seguro procesado por Mercado Pago. Tus cursos se habilitan al
          confirmarse el pago.
        </Typography>
      </Box>

      {isRetry && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Tu intento anterior fue rechazado. Puedes intentarlo de nuevo con el
          mismo medio u otro diferente.
        </Alert>
      )}

      {submitError && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          onClose={() => setSubmitError('')}
        >
          {submitError}
        </Alert>
      )}

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          gap: 3,
          alignItems: 'flex-start',
        }}
      >
        {/* Payment Brick */}
        <Paper
          elevation={3}
          sx={{
            flex: 1,
            width: '100%',
            p: { xs: 2, sm: 3 },
            order: { xs: 2, lg: 1 },
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              mb: 2,
            }}
          >
            <LockOutlinedIcon sx={{ color: 'primary.main' }} />
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Elige tu medio de pago
            </Typography>
          </Box>

          {brickError && (
            <Alert
              severity="warning"
              sx={{ mb: 2 }}
              onClose={() => setBrickError('')}
            >
              {brickError}
            </Alert>
          )}

          <Box sx={{ position: 'relative' }}>
            {(!brickReady || !mpReady) && (
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  minHeight: 360,
                }}
              >
                <CircularProgress size={32} />
                <Typography variant="body2" color="text.secondary">
                  Cargando medios de pago...
                </Typography>
              </Box>
            )}

            {mpReady && initialization && customization && (
              <Box
                sx={{
                  opacity: brickReady ? 1 : 0,
                  transition: 'opacity 0.2s ease',
                }}
              >
                <Payment
                  initialization={initialization}
                  customization={customization}
                  locale="es-MX"
                  onReady={() => {
                    setBrickReady(true);
                    setBrickError('');
                  }}
                  onError={(brickFailure) => {
                    setBrickError(
                      brickFailure?.message ||
                        'No se pudieron cargar los medios de pago.',
                    );
                  }}
                  onSubmit={handleSubmit}
                />
              </Box>
            )}
          </Box>

          <Divider sx={{ my: 3 }} />
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mb: 1 }}
          >
            ¿El formulario no carga o prefieres pagar en otra ventana?
          </Typography>
          <Button
            size="small"
            variant="text"
            startIcon={<OpenInNewIcon />}
            onClick={handleCheckoutPro}
            disabled={processing}
          >
            Pagar con Mercado Pago
          </Button>
        </Paper>

        {/* Resumen de la orden */}
        <Paper
          elevation={3}
          sx={{
            width: { xs: '100%', lg: 380 },
            flexShrink: 0,
            overflow: 'hidden',
            order: { xs: 1, lg: 2 },
            position: { lg: 'sticky' },
            top: { lg: 96 },
          }}
        >
          <Box
            sx={{
              background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)',
              color: '#ffffff',
              p: 3,
            }}
          >
            <Typography
              variant="overline"
              sx={{ opacity: 0.85, letterSpacing: 1.2 }}
            >
              Resumen de compra
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 'bold', lineHeight: 1.2 }}>
              {formatMoney(order.amountCents, order.currency)}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.5 }}>
              {itemCount} {itemCount === 1 ? 'curso' : 'cursos'} · Pago único
            </Typography>
          </Box>

          <Box sx={{ p: 3 }}>
            {order.items.map((item) => (
              <Box
                key={item.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 2,
                  mb: 1.5,
                }}
              >
                <Typography variant="body2" sx={{ lineHeight: 1.4 }}>
                  {item.titulo}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}
                >
                  {formatMoney(item.unitAmountCents, order.currency)}
                </Typography>
              </Box>
            ))}

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography sx={{ fontWeight: 'bold' }}>Total</Typography>
              <Typography sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                {formatMoney(order.amountCents, order.currency)}
              </Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Correo del comprador
              </Typography>
              <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                {order.payerEmail}
              </Typography>
            </Box>

            <Stack spacing={1}>
              {(config?.maxInstallments ?? 0) > 1 && (
                <Chip
                  size="small"
                  color="primary"
                  variant="outlined"
                  label={`Meses sin intereses hasta ${
                    config?.maxInstallments ?? 12
                  } cuotas`}
                  sx={{ justifyContent: 'flex-start' }}
                />
              )}
              <Chip
                size="small"
                icon={<LockOutlinedIcon />}
                label="Pago protegido por Mercado Pago"
                variant="outlined"
                sx={{ justifyContent: 'flex-start' }}
              />
            </Stack>
          </Box>
        </Paper>
      </Box>

      <Backdrop
        open={processing}
        sx={{
          zIndex: (theme) => theme.zIndex.modal + 1,
          color: '#ffffff',
          flexDirection: 'column',
          gap: 2,
          backdropFilter: 'blur(4px)',
          backgroundColor: 'rgba(0, 0, 0, 0.72)',
        }}
      >
        <CircularProgress color="inherit" />
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Procesando tu pago...
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          No cierres esta ventana.
        </Typography>
      </Backdrop>
    </Container>
  );
};

export default PaymentCheckout;
