import type { Plugin } from 'payload';
import type { MercadoPagoPluginConfig } from './types.js';
export type * from './types.js';
export { createPreference } from './lib/preferences.js';
export { cancelPayment, getPaymentFromApi, refundPayment, searchPayments, syncPayment, syncPaymentByExternalReference, upsertPaymentFromApi, } from './lib/payments.js';
export { getClients, getSdkConfig } from './lib/client.js';
export { computeWebhookUrl, defaultAdminAccess, isConfigured, resolveConfig, } from './lib/config.js';
export { MercadoPagoError, MercadoPagoNotConfiguredError, MercadoPagoValidationError, } from './lib/errors.js';
export { verifyWebhookSignature } from './lib/signature.js';
export { mapMercadoPagoStatus, shouldApplyStatus } from './lib/status.js';
/**
 * Adds Mercado Pago Checkout Pro, a signed webhook endpoint, payment records,
 * webhook audit logs, refunds and reconciliation helpers to Payload.
 */
export declare const mercadoPagoPlugin: (incomingConfig?: MercadoPagoPluginConfig) => Plugin;
//# sourceMappingURL=index.d.ts.map