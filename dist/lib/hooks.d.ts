import type { Payload, PayloadRequest } from 'payload';
import type { MercadoPagoApiPayment, MercadoPagoPayment, MercadoPagoPaymentStatus, MercadoPagoResolvedConfig } from '../types.js';
export declare function runPaymentHooks(args: {
    config: MercadoPagoResolvedConfig;
    created: boolean;
    mpPayment: MercadoPagoApiPayment;
    payload: Payload;
    payment: MercadoPagoPayment;
    previousStatus?: MercadoPagoPaymentStatus;
    req?: PayloadRequest;
}): Promise<void>;
//# sourceMappingURL=hooks.d.ts.map