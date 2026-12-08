import { apiRequest, isApiEnabled } from './apiClient';
import type {
  CheckoutConfig,
  CheckoutOrder,
  CheckoutPreference,
  PaymentOrder,
  ProcessPaymentResult,
} from '../types/payment';

const ensureApi = (): void => {
  if (!isApiEnabled()) {
    throw new Error(
      'El pago en línea no está disponible en este modo. Configura REACT_APP_API_URL.',
    );
  }
};

let checkoutConfigCache: Promise<CheckoutConfig> | null = null;

const normalizeCursoIds = (cursoIds: string[]): number[] =>
  Array.from(
    new Set(
      cursoIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  );

/**
 * Servicio de pagos con Mercado Pago.
 *
 * El backend crea la orden, valida los montos y procesa el pago. Esta capa
 * solo transporta los datos del Payment Brick. El acceso a los cursos lo
 * otorga el backend (webhook o confirmación real), nunca esta pantalla.
 */
export const paymentService = {
  isEnabled: (): boolean => isApiEnabled(),

  /** Configuración pública del Payment Brick (Public Key + medios reales). */
  getCheckoutConfig: async (): Promise<CheckoutConfig> => {
    ensureApi();

    // Los medios de pago cambian poco: se reutiliza la misma consulta
    // durante la sesión y solo se reintenta si falló.
    if (!checkoutConfigCache) {
      checkoutConfigCache = apiRequest<CheckoutConfig>(
        '/checkout/config',
      ).catch((error) => {
        checkoutConfigCache = null;
        throw error;
      });
    }

    return checkoutConfigCache;
  },

  /** Crea la orden interna y la preferencia sin redirigir al usuario. */
  createOrder: async (cursoIds: string[]): Promise<CheckoutOrder> => {
    ensureApi();

    const ids = normalizeCursoIds(cursoIds);
    if (ids.length === 0) {
      throw new Error('Selecciona al menos un curso para pagar.');
    }

    return apiRequest<CheckoutOrder>('/checkout/order', {
      method: 'POST',
      body: { cursoIds: ids },
    });
  },

  /**
   * Procesa tarjeta, efectivo o ATM con el backend.
   *
   * El `formData` del Brick solo aporta token, método, cuotas y pagador;
   * el monto y la moneda salen de la orden guardada en la base de datos.
   */
  processPayment: async (params: {
    orderId: string;
    selectedPaymentMethod: string;
    formData: unknown;
  }): Promise<ProcessPaymentResult> => {
    ensureApi();
    return apiRequest<ProcessPaymentResult>('/checkout/process', {
      method: 'POST',
      body: {
        orderId: params.orderId,
        selectedPaymentMethod: params.selectedPaymentMethod,
        formData: params.formData,
      },
    });
  },

  /** Consulta el estado real de una orden en el backend. */
  getOrder: async (orderId: string): Promise<PaymentOrder> => {
    ensureApi();
    return apiRequest<PaymentOrder>(`/orders/${encodeURIComponent(orderId)}`);
  },

  /**
   * Respaldo con Checkout Pro: crea la orden y devuelve la URL de pago.
   *
   * Se conserva por si el Payment Brick no está disponible o se necesita
   * regresar al flujo anterior.
   */
  createCheckoutPreference: async (
    cursoIds: string[],
  ): Promise<CheckoutPreference> => {
    ensureApi();

    const ids = normalizeCursoIds(cursoIds);
    if (ids.length === 0) {
      throw new Error('Selecciona al menos un curso para pagar.');
    }

    return apiRequest<CheckoutPreference>('/checkout/preference', {
      method: 'POST',
      body: { cursoIds: ids },
    });
  },
};
