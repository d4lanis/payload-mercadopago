import type { MercadoPagoApiPayment, MercadoPagoPayment } from '../types.js';
export declare function toIsoString(value: unknown): string | undefined;
export declare function getPaymentId(payment: MercadoPagoApiPayment): string | undefined;
export declare function getPaymentStatus(payment: MercadoPagoApiPayment): MercadoPagoPayment['status'];
export declare function getRefundedAmount(payment: MercadoPagoApiPayment): number;
export declare function getTransactionDetails(payment: MercadoPagoApiPayment): {
    netReceivedAmount?: number;
    totalPaidAmount?: number;
};
export declare function mapPayer(payment: MercadoPagoApiPayment): {
    payerEmail?: string;
    payerName?: string;
};
export declare function mapRefunds(payment: MercadoPagoApiPayment): Array<{
    refundId: string;
    amount: number;
    status?: string;
    dateCreated?: string;
    raw: Record<string, unknown>;
}>;
export declare function mapPaymentToDoc(payment: MercadoPagoApiPayment, previous?: MercadoPagoPayment | null): Record<string, unknown>;
//# sourceMappingURL=mappers.d.ts.map