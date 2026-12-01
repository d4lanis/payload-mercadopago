import type { MercadoPagoPaymentStatus } from '../types.js';
export declare function mapMercadoPagoStatus(status: unknown): MercadoPagoPaymentStatus;
export declare function statusRank(status: MercadoPagoPaymentStatus): number;
export declare function isFinalStatus(status: MercadoPagoPaymentStatus): boolean;
/**
 * Mercado Pago can deliver webhooks out of order. Once a payment has been
 * approved or refunded, an older "pending"/"rejected" event must not roll it
 * back. This also lets a late approval win over an earlier rejection.
 */
export declare function shouldApplyStatus(previous: MercadoPagoPaymentStatus | undefined, next: MercadoPagoPaymentStatus): boolean;
export declare function normalizeStatus(status: unknown): MercadoPagoPaymentStatus;
//# sourceMappingURL=status.d.ts.map