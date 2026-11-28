import { parseMercadoPagoPaymentId, parseWalletReference } from './wallet-reference';

describe('wallet-reference', () => {
  it('extrae el id del pedido de la referencia de una preferencia de la tienda', () => {
    expect(parseWalletReference('wallet:3f0c2a54-8a7e-4f3e-9d0b-1c2d3e4f5a6b')).toBe(
      '3f0c2a54-8a7e-4f3e-9d0b-1c2d3e4f5a6b',
    );
  });

  it.each([null, undefined, '', 'wallet:', 'otra-cosa'])(
    'ignora referencias que no son de "Cuenta de Mercado Pago" (%s)',
    (value) => {
      expect(parseWalletReference(value)).toBeNull();
    },
  );

  it('acepta solo ids de pago numéricos (MP manda "null" si no hubo pago)', () => {
    expect(parseMercadoPagoPaymentId('123456789')).toBe('123456789');
    expect(parseMercadoPagoPaymentId('null')).toBeNull();
    expect(parseMercadoPagoPaymentId('12a')).toBeNull();
    expect(parseMercadoPagoPaymentId(null)).toBeNull();
  });
});
