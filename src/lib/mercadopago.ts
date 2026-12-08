import { initMercadoPago } from '@mercadopago/sdk-react';

/**
 * Inicializa el SDK de Mercado Pago una sola vez por Public Key.
 *
 * `initMercadoPago` es global para toda la aplicación. Reinicializarlo con
 * la misma llave es inocuo, pero el guard evita trabajo extra y permite
 * cambiar de cuenta en desarrollo sin recargar la página.
 */
let initializedPublicKey: string | null = null;

export const ensureMercadoPago = (publicKey: string): void => {
  const key = publicKey.trim();
  if (!key) {
    throw new Error('Falta la Public Key de Mercado Pago.');
  }
  if (initializedPublicKey === key) return;

  initMercadoPago(key, { locale: 'es-MX' });
  initializedPublicKey = key;
};

export const isMercadoPagoInitialized = (publicKey: string): boolean =>
  initializedPublicKey === publicKey.trim();
