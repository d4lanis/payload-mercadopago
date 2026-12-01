import type { Payload, PayloadRequest } from 'payload';
import type { CreatePreferenceInput, CreatePreferenceResult, MercadoPagoResolvedConfig } from '../types.js';
export declare function normalizeNotificationUrl(value: string | undefined): string | undefined;
export declare function buildPreferenceBody(input: CreatePreferenceInput, config: MercadoPagoResolvedConfig): Record<string, unknown>;
export declare function createPreference(args: {
    config: MercadoPagoResolvedConfig;
    input: CreatePreferenceInput;
    payload: Payload;
    req?: PayloadRequest;
}): Promise<CreatePreferenceResult>;
//# sourceMappingURL=preferences.d.ts.map