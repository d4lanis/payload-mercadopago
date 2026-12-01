export type VerifySignatureInput = {
    xSignature?: string | null;
    xRequestId?: string | null;
    dataId?: string | null;
    secret?: string | null;
};
export type ParsedSignature = {
    ts?: string;
    v1?: string;
};
export declare function parseSignatureHeader(header: string): ParsedSignature;
/**
 * Builds Mercado Pago's canonical webhook manifest. Values that were not sent
 * by Mercado Pago must be omitted from the manifest.
 *
 * @see https://www.mercadopago.com.mx/developers/en/docs/checkout-pro/additional-content/notifications/webhooks
 */
export declare function buildSignatureManifest(input: {
    dataId?: string | null;
    requestId?: string | null;
    ts?: string | null;
}): string;
export declare function computeSignature(manifest: string, secret: string): string;
export declare function verifyWebhookSignature(input: VerifySignatureInput): boolean;
//# sourceMappingURL=signature.d.ts.map