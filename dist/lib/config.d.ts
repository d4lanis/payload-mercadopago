import type { Access, Payload } from 'payload';
import type { MercadoPagoEndpointConfig, MercadoPagoPluginConfig, MercadoPagoResolvedConfig } from '../types.js';
export declare const DEFAULT_PAYMENTS_SLUG = "mercadopago-payments";
export declare const DEFAULT_EVENTS_SLUG = "mercadopago-events";
export declare const DEFAULT_SETTINGS_SLUG = "mercadopago-settings";
export declare const DEFAULT_ENDPOINTS: MercadoPagoEndpointConfig;
export declare const defaultAdminAccess: Access;
export declare function readMercadoPagoSettings(payload: Payload, slug: string | null): Promise<Record<string, unknown> | null>;
export declare function computeWebhookUrl(payload: Payload, webhookPath: string): string | undefined;
export declare function resolveConfig(payload: Payload, pluginConfig?: MercadoPagoPluginConfig): Promise<MercadoPagoResolvedConfig>;
export declare function isConfigured(config: MercadoPagoResolvedConfig): boolean;
export declare function assertConfigured(config: MercadoPagoResolvedConfig): asserts config is MercadoPagoResolvedConfig & {
    accessToken: string;
};
export declare function assertEnabled(config: MercadoPagoResolvedConfig): asserts config is MercadoPagoResolvedConfig & {
    accessToken: string;
};
//# sourceMappingURL=config.d.ts.map