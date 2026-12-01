import { MercadoPagoNotConfiguredError } from './errors.js';
export const DEFAULT_PAYMENTS_SLUG = 'mercadopago-payments';
export const DEFAULT_EVENTS_SLUG = 'mercadopago-events';
export const DEFAULT_SETTINGS_SLUG = 'mercadopago-settings';
export const DEFAULT_ENDPOINTS = {
    webhookPath: '/mercadopago/webhook',
    refundPath: '/mercadopago/refund',
    syncPath: '/mercadopago/sync',
    reconcilePath: '/mercadopago/reconcile',
    statusPath: '/mercadopago/status',
};
const DEFAULT_CHECKOUT = {
    statementDescriptor: 'PAYLOAD',
    maxInstallments: 12,
    binaryMode: false,
    autoReturn: 'approved',
    expirationMinutes: 30,
    paymentMethods: {
        creditCard: true,
        debitCard: true,
        ticket: true,
        bankTransfer: true,
        accountMoney: true,
    },
    excludedPaymentTypes: [],
    excludedPaymentMethods: [],
};
export const defaultAdminAccess = ({ req }) => Boolean(req.user);
function stringValue(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}
function numberValue(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function booleanValue(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
}
function autoReturnValue(value, fallback) {
    if (value === false || value === 'none')
        return false;
    if (value === 'approved' || value === 'all')
        return value;
    return fallback;
}
function environmentValue(configured, accessToken) {
    if (configured === 'sandbox' || configured === 'production')
        return configured;
    const envValue = process.env.MP_ENVIRONMENT;
    if (envValue === 'sandbox' || envValue === 'production')
        return envValue;
    return accessToken?.startsWith('TEST-') ? 'sandbox' : 'production';
}
function mergePaymentMethods(pluginValue, settingsValue) {
    return {
        ...DEFAULT_CHECKOUT.paymentMethods,
        ...(settingsValue || {}),
        ...(pluginValue || {}),
    };
}
export async function readMercadoPagoSettings(payload, slug) {
    if (!slug)
        return null;
    try {
        const settings = await payload.findGlobal({
            slug,
            depth: 0,
            overrideAccess: true,
        });
        return settings || null;
    }
    catch {
        // The global may not exist yet while a migration is pending. Defaults are safe.
        return null;
    }
}
export function computeWebhookUrl(payload, webhookPath) {
    const serverURL = stringValue(payload.config.serverURL) ||
        stringValue(process.env.SERVER_URL) ||
        stringValue(process.env.NEXT_PUBLIC_SERVER_URL);
    if (!serverURL)
        return undefined;
    const apiRoute = stringValue(payload.config.routes?.api) || '/api';
    return `${serverURL.replace(/\/$/, '')}${apiRoute.startsWith('/') ? apiRoute : `/${apiRoute}`}${webhookPath}`;
}
export async function resolveConfig(payload, pluginConfig = {}) {
    const accessToken = stringValue(pluginConfig.accessToken) || stringValue(process.env.MP_ACCESS_TOKEN);
    const publicKey = stringValue(pluginConfig.publicKey) || stringValue(process.env.MP_PUBLIC_KEY);
    const webhookSecret = stringValue(pluginConfig.webhookSecret) || stringValue(process.env.MP_WEBHOOK_SECRET);
    const endpoints = {
        ...DEFAULT_ENDPOINTS,
        ...(pluginConfig.endpoints || {}),
    };
    const slugs = {
        payments: pluginConfig.collections?.payments === false
            ? DEFAULT_PAYMENTS_SLUG
            : pluginConfig.collections?.payments || DEFAULT_PAYMENTS_SLUG,
        events: pluginConfig.collections?.events === false
            ? DEFAULT_EVENTS_SLUG
            : pluginConfig.collections?.events || DEFAULT_EVENTS_SLUG,
        settings: pluginConfig.globals?.settings === false
            ? null
            : pluginConfig.globals?.settings || DEFAULT_SETTINGS_SLUG,
    };
    const settings = await readMercadoPagoSettings(payload, slugs.settings);
    const settingsPaymentMethods = settings?.paymentMethods && typeof settings.paymentMethods === 'object'
        ? settings.paymentMethods
        : undefined;
    const checkout = {
        autoReturn: autoReturnValue(pluginConfig.checkout?.autoReturn ?? settings?.autoReturn, DEFAULT_CHECKOUT.autoReturn),
        binaryMode: booleanValue(pluginConfig.checkout?.binaryMode ?? settings?.binaryMode, DEFAULT_CHECKOUT.binaryMode),
        excludedPaymentMethods: pluginConfig.checkout?.excludedPaymentMethods || DEFAULT_CHECKOUT.excludedPaymentMethods,
        excludedPaymentTypes: pluginConfig.checkout?.excludedPaymentTypes || DEFAULT_CHECKOUT.excludedPaymentTypes,
        expirationMinutes: numberValue(pluginConfig.checkout?.expirationMinutes ?? settings?.expirationMinutes, DEFAULT_CHECKOUT.expirationMinutes),
        maxInstallments: numberValue(pluginConfig.checkout?.maxInstallments ?? settings?.maxInstallments, DEFAULT_CHECKOUT.maxInstallments),
        notificationUrl: stringValue(pluginConfig.checkout?.notificationUrl) ||
            stringValue(settings?.notificationUrl) ||
            stringValue(process.env.MP_NOTIFICATION_URL) ||
            computeWebhookUrl(payload, endpoints.webhookPath),
        paymentMethods: mergePaymentMethods(pluginConfig.checkout?.paymentMethods, settingsPaymentMethods),
        statementDescriptor: stringValue(pluginConfig.checkout?.statementDescriptor) ||
            stringValue(settings?.statementDescriptor) ||
            stringValue(process.env.MP_STATEMENT_DESCRIPTOR) ||
            DEFAULT_CHECKOUT.statementDescriptor,
    };
    return {
        accessToken,
        accessAdmin: pluginConfig.access?.admin || defaultAdminAccess,
        adminGroup: pluginConfig.admin?.group || 'Pagos',
        allowUnsignedWebhooks: pluginConfig.allowUnsignedWebhooks ?? false,
        checkout,
        cronSecret: stringValue(pluginConfig.cronSecret) || stringValue(process.env.MP_CRON_SECRET),
        enabled: pluginConfig.enabled ?? booleanValue(settings?.enabled, true),
        endpoints,
        environment: environmentValue(pluginConfig.environment, accessToken),
        hooks: pluginConfig.hooks || {},
        publicKey,
        slugs,
        webhookSecret,
    };
}
export function isConfigured(config) {
    return Boolean(config.enabled && config.accessToken);
}
export function assertConfigured(config) {
    if (!config.accessToken) {
        throw new MercadoPagoNotConfiguredError('Mercado Pago is not configured. Set MP_ACCESS_TOKEN.');
    }
}
export function assertEnabled(config) {
    assertConfigured(config);
    if (!config.enabled) {
        throw new MercadoPagoNotConfiguredError('Mercado Pago is disabled.');
    }
}
//# sourceMappingURL=config.js.map