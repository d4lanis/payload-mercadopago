import type { PayloadRequest } from 'payload';
import type { MercadoPagoResolvedConfig } from '../types.js';
type ParsedWebhook = {
    action?: string;
    body: Record<string, unknown>;
    dataId?: string;
    eventId: string;
    liveMode?: boolean;
    rawBody: string;
    type: string;
};
export declare function parseWebhook(req: PayloadRequest): Promise<ParsedWebhook>;
export declare function handleMercadoPagoWebhook(args: {
    config: MercadoPagoResolvedConfig;
    req: PayloadRequest;
}): Promise<Response>;
export {};
//# sourceMappingURL=webhook.d.ts.map