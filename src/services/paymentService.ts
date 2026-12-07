import { apiRequest, isApiEnabled } from './apiClient';
import type { CheckoutPreference, PaymentOrder } from '../types/payment';

const ensureApi = (): void => {
  if (!isApiEnabled()) {
    throw new Error(
      'El pago en línea no está disponible en este modo. Configura REACT_APP_API_URL.',
    );
  }
};

/**
 * Servicio de pagos con Mercado Pago.
 *
 * El backend crea la orden y la preferencia; aquí solo se piden los datos
 * y se muestra el estado. El acceso a los cursos lo otorga el webhook,
 * nunca esta pantalla.
 */
export const paymentService = {
  isEnabled: (): boolean => isApiEnabled(),

  /** Crea la preferencia de Checkout Pro y devuelve la URL de pago. */
  createCheckoutPreference: async (
    cursoIds: string[],
  ): Promise<CheckoutPreference> => {
    ensureApi();

    const ids = Array.from(
      new Set(
        cursoIds
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    );

    if (ids.length === 0) {
      throw new Error('Selecciona al menos un curso para pagar.');
    }

    return apiRequest<CheckoutPreference>('/checkout/preference', {
      method: 'POST',
      body: { cursoIds: ids },
    });
  },

  /** Consulta el estado real de una orden en el backend. */
  getOrder: async (orderId: string): Promise<PaymentOrder> => {
    ensureApi();
    return apiRequest<PaymentOrder>(`/orders/${encodeURIComponent(orderId)}`);
  },
};
