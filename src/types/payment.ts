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
  externalReference: string;
  createdAt: string;
  updatedAt: string;
  items: PaymentOrderItem[];
}

export interface CheckoutPreference {
  orderId: string;
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint?: string;
  isSandbox: boolean;
  amountCents: number;
  currency: string;
}
