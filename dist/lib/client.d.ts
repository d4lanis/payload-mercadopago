import { MercadoPagoConfig, MerchantOrder, Payment, PaymentRefund, Preference } from 'mercadopago';
import type { MercadoPagoResolvedConfig } from '../types.js';
export type MercadoPagoClients = {
    config: MercadoPagoConfig;
    merchantOrder: MerchantOrder;
    payment: Payment;
    preference: Preference;
    refund: PaymentRefund;
};
export declare function getSdkConfig(config: MercadoPagoResolvedConfig): MercadoPagoConfig;
export declare function getClients(config: MercadoPagoResolvedConfig): MercadoPagoClients;
//# sourceMappingURL=client.d.ts.map