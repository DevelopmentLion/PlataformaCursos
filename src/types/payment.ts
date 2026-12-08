export type PaymentOrderStatus =
  | 'pending'
  | 'in_process'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'refunded'
  | 'charged_back';

export interface PaymentOrderItem {
  id: string;
  cursoId: string;
  titulo: string;
  unitAmountCents: number;
  quantity: number;
}

export interface PaymentOrder {
  id: string;
  usuarioId: string;
  description: string;
  amountCents: number;
  currency: string;
  payerEmail: string;
  status: PaymentOrderStatus;
  statusDetail?: string;
  mpPreferenceId?: string;
  mpPaymentId?: string;
  paymentMethodId?: string;
  paymentTypeId?: string;
  externalResourceUrl?: string;
  externalReference: string;
  createdAt: string;
  updatedAt: string;
  items: PaymentOrderItem[];
}

/** Medios de pago activos que devuelve Mercado Pago para el sitio. */
export interface CheckoutConfigMethods {
  creditCard?: string[];
  debitCard?: string[];
  prepaidCard?: string[];
  ticket?: string[];
  atm?: string[];
  mercadoPago?: string[];
}

/**
 * Configuración pública del Payment Brick.
 *
 * Solo incluye la Public Key y los medios reales de la cuenta; el Access
 * Token vive exclusivamente en el Worker.
 */
export interface CheckoutConfig {
  publicKey: string;
  siteId: string;
  minInstallments: number;
  maxInstallments: number;
  methods: CheckoutConfigMethods;
}

/** Orden creada por el backend para pagar dentro de la plataforma. */
export interface CheckoutOrder {
  orderId: string;
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint?: string;
  isSandbox: boolean;
  amountCents: number;
  currency: string;
  payer: {
    email: string;
    name?: string;
  };
}

/** Respuesta de POST /checkout/process. */
export interface ProcessPaymentResult {
  orderId: string;
  status: PaymentOrderStatus;
  statusDetail?: string;
  paymentId?: string;
  paymentMethodId?: string;
  paymentTypeId?: string;
  externalResourceUrl?: string;
  amountCents?: number;
  currency?: string;
  alreadyPaid?: boolean;
}

/** Respaldo: Checkout Pro (redirección a Mercado Pago). */
export interface CheckoutPreference {
  orderId: string;
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint?: string;
  isSandbox: boolean;
  amountCents: number;
  currency: string;
}
