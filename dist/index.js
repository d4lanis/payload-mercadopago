import { buildEventsCollection } from './collections/events.js';
import { buildPaymentsCollection } from './collections/payments.js';
import { buildEndpoints } from './endpoints/index.js';
import { buildSettingsGlobal } from './globals/settings.js';
import { DEFAULT_EVENTS_SLUG, DEFAULT_PAYMENTS_SLUG, DEFAULT_SETTINGS_SLUG, defaultAdminAccess, } from './lib/config.js';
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
export const mercadoPagoPlugin = (incomingConfig = {}) => {
    const plugin = (config) => {
        const access = incomingConfig.access?.admin || defaultAdminAccess;
        const adminGroup = incomingConfig.admin?.group || 'Pagos';
        const paymentsSlug = incomingConfig.collections?.payments || DEFAULT_PAYMENTS_SLUG;
        const eventsSlug = incomingConfig.collections?.events || DEFAULT_EVENTS_SLUG;
        const settingsSlug = incomingConfig.globals?.settings === false
            ? null
            : incomingConfig.globals?.settings || DEFAULT_SETTINGS_SLUG;
        const collections = [...(config.collections || [])];
        if (!collections.some((collection) => collection.slug === paymentsSlug)) {
            collections.push(buildPaymentsCollection({
                access,
                adminGroup,
                slug: paymentsSlug,
            }));
        }
        if (!collections.some((collection) => collection.slug === eventsSlug)) {
            collections.push(buildEventsCollection({
                access,
                adminGroup,
                slug: eventsSlug,
            }));
        }
        const globals = [...(config.globals || [])];
        if (settingsSlug &&
            !globals.some((global) => global.slug === settingsSlug)) {
            globals.push(buildSettingsGlobal({
                access,
                adminGroup,
                slug: settingsSlug,
            }));
        }
        return {
            ...config,
            collections,
            endpoints: [...(config.endpoints || []), ...buildEndpoints(incomingConfig)],
            globals,
        };
    };
    return Object.assign(plugin, { slug: 'payload-mercadopago' });
};
//# sourceMappingURL=index.js.map