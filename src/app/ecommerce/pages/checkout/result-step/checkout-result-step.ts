import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import type { Order } from '../../../../core/orders/order.model';
import { OrdersService } from '../../../../core/orders/orders.service';
import type { ProcessPaymentResponse } from '../../../../core/payments/payment.model';
import { PaymentsService } from '../../../../core/payments/payments.service';
import { statusDetailLabel } from '../../../../core/payments/status-detail-label';
import {
  parseMercadoPagoPaymentId,
  parseWalletReference,
} from '../../../../core/payments/wallet-reference';
import { CheckoutService } from '../checkout.service';

type ResultKind = 'approved' | 'pending' | 'rejected' | 'abandoned' | 'unknown';

/**
 * Paso 4/4. Se llega de dos formas:
 * - Tarjeta: desde el paso de pago, con la respuesta de `PaymentsService.processPayment` (ya
 *   confirmada por el backend contra Mercado Pago).
 * - Cuenta de Mercado Pago: Mercado Pago redirige acá (`back_urls` de la preferencia) con
 *   `payment_id` y `external_reference` en la URL. Esos parámetros solo dicen QUÉ pago mirar:
 *   el estado se le pide al backend, que lo consulta a Mercado Pago (nunca se usa el `status`
 *   de la URL). Es una página nueva (la app se recargó), por eso se vuelve a cargar el pedido.
 */
@Component({
  selector: 'app-checkout-result-step',
  imports: [RouterLink],
  templateUrl: './checkout-result-step.html',
  styleUrl: './checkout-result-step.css',
})
export default class CheckoutResultStep implements OnInit {
  private readonly checkoutService = inject(CheckoutService);
  private readonly ordersService = inject(OrdersService);
  private readonly paymentsService = inject(PaymentsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly result = signal<ProcessPaymentResponse | null>(
    this.checkoutService.lastPaymentResult(),
  );
  protected readonly order = signal<Order | null>(this.ordersService.currentOrder());
  protected readonly loading = signal(false);
  /** El comprador volvió de Mercado Pago sin un pago (cerró, apretó "volver", venció). */
  protected readonly abandoned = signal(false);
  protected readonly confirmError = signal<string | null>(null);

  protected readonly kind = computed<ResultKind>(() => {
    if (this.abandoned()) return 'abandoned';
    switch (this.result()?.paymentStatus) {
      case 'approved':
        return 'approved';
      case 'pending':
      case 'in_process':
        return 'pending';
      case 'rejected':
        return 'rejected';
      default:
        return 'unknown';
    }
  });

  protected readonly canRetry = computed(
    () =>
      (this.kind() === 'rejected' || this.kind() === 'abandoned') &&
      this.order()?.status === 'pending_payment',
  );

  protected readonly rejectionReason = computed(() =>
    statusDetailLabel(this.result()?.statusDetail),
  );

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    const walletOrderId = parseWalletReference(params.get('external_reference'));

    if (walletOrderId) {
      await this.handleMercadoPagoReturn(
        walletOrderId,
        parseMercadoPagoPaymentId(params.get('payment_id') ?? params.get('collection_id')),
      );
      return;
    }

    if (!this.result()) {
      void this.router.navigateByUrl('/cuenta/pedidos');
    }
  }

  protected retry(): void {
    void this.router.navigateByUrl('/checkout/pago');
  }

  private async handleMercadoPagoReturn(orderId: string, paymentId: string | null): Promise<void> {
    this.loading.set(true);
    // Sacar los parámetros de MP de la barra de direcciones (recargar no debe re-confirmar ni
    // dejar un link con datos del pago para compartir por error).
    void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });

    if (paymentId) {
      const confirmation = await this.paymentsService.confirmWalletPayment(orderId, paymentId);
      if (confirmation.success) {
        this.result.set(confirmation.response);
      } else {
        this.confirmError.set(confirmation.message);
      }
    } else {
      this.abandoned.set(true);
    }

    const order = await this.ordersService.myOrder(orderId);
    this.ordersService.setCurrentOrder(order);
    this.order.set(order);
    this.loading.set(false);
  }
}
