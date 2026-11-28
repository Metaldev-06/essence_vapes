/**
 * Espejo de `wallet-reference.helper.ts` del backend: el `external_reference` de las
 * preferencias de "Cuenta de Mercado Pago" es `wallet:<id de la orden>`, y Mercado Pago lo
 * devuelve en la URL de vuelta. Solo sirve para saber qué pedido mostrar: el estado real del
 * pago lo confirma siempre el backend.
 */
const WALLET_REFERENCE_PREFIX = 'wallet:';

export const parseWalletReference = (reference: string | null | undefined): string | null => {
  if (!reference?.startsWith(WALLET_REFERENCE_PREFIX)) return null;
  const orderId = reference.slice(WALLET_REFERENCE_PREFIX.length).trim();
  return orderId.length > 0 ? orderId : null;
};

/** `payment_id`/`collection_id` válido (numérico) - MP manda la cadena "null" si no hubo pago. */
export const parseMercadoPagoPaymentId = (value: string | null | undefined): string | null =>
  value && /^\d{1,20}$/.test(value) ? value : null;
