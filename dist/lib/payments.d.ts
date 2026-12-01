import type { Payload, PayloadRequest } from 'payload';
import type { MercadoPagoApiPayment, MercadoPagoPayment, MercadoPagoResolvedConfig, RefundPaymentInput, SearchPaymentsOptions, SyncPaymentResult } from '../types.js';
export declare function upsertPaymentFromApi(args: {
    config: MercadoPagoResolvedConfig;
    mpPayment: MercadoPagoApiPayment;
    payload: Payload;
    req?: PayloadRequest;
    runHooks?: boolean;
}): Promise<SyncPaymentResult>;
export declare function getPaymentFromApi(args: {
    config: MercadoPagoResolvedConfig;
    paymentId: string;
}): Promise<MercadoPagoApiPayment>;
export declare function syncPayment(args: {
    config: MercadoPagoResolvedConfig;
    paymentId: string;
    payload: Payload;
    req?: PayloadRequest;
    runHooks?: boolean;
}): Promise<SyncPaymentResult>;
export declare function searchPayments(args: {
    config: MercadoPagoResolvedConfig;
    options: SearchPaymentsOptions;
}): Promise<MercadoPagoApiPayment[]>;
export declare function syncPaymentByExternalReference(args: {
    config: MercadoPagoResolvedConfig;
    externalReference: string;
    payload: Payload;
    req?: PayloadRequest;
    limit?: number;
    runHooks?: boolean;
}): Promise<SyncPaymentResult>;
export declare function refundPayment(args: {
    config: MercadoPagoResolvedConfig;
    input: RefundPaymentInput;
    payload: Payload;
    req?: PayloadRequest;
}): Promise<{
    payment: MercadoPagoPayment;
    paymentResult: SyncPaymentResult;
    refund: Record<string, unknown>;
}>;
export declare function cancelPayment(args: {
    config: MercadoPagoResolvedConfig;
    paymentId: string;
    payload: Payload;
    req?: PayloadRequest;
}): Promise<SyncPaymentResult>;
//# sourceMappingURL=payments.d.ts.map