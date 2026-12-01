import { createHmac, timingSafeEqual } from 'node:crypto';
export function parseSignatureHeader(header) {
    const parsed = {};
    for (const part of header.split(',')) {
        const separator = part.indexOf('=');
        if (separator === -1)
            continue;
        const key = part.slice(0, separator).trim();
        const value = part.slice(separator + 1).trim();
        if (!key || !value)
            continue;
        if (key === 'ts')
            parsed.ts = value;
        if (key === 'v1')
            parsed.v1 = value;
    }
    return parsed;
}
/**
 * Builds Mercado Pago's canonical webhook manifest. Values that were not sent
 * by Mercado Pago must be omitted from the manifest.
 *
 * @see https://www.mercadopago.com.mx/developers/en/docs/checkout-pro/additional-content/notifications/webhooks
 */
export function buildSignatureManifest(input) {
    const parts = [];
    if (input.dataId)
        parts.push(`id:${input.dataId}`);
    if (input.requestId)
        parts.push(`request-id:${input.requestId}`);
    if (input.ts)
        parts.push(`ts:${input.ts}`);
    return parts.length > 0 ? `${parts.join(';')};` : '';
}
export function computeSignature(manifest, secret) {
    return createHmac('sha256', secret).update(manifest).digest('hex');
}
export function verifyWebhookSignature(input) {
    if (!input.secret || !input.xSignature)
        return false;
    const { ts, v1 } = parseSignatureHeader(input.xSignature);
    if (!ts || !v1)
        return false;
    const manifest = buildSignatureManifest({
        dataId: input.dataId,
        requestId: input.xRequestId,
        ts,
    });
    if (!manifest)
        return false;
    const expected = computeSignature(manifest, input.secret);
    const expectedBuffer = Buffer.from(expected, 'utf8');
    const receivedBuffer = Buffer.from(v1.toLowerCase(), 'utf8');
    if (expectedBuffer.length !== receivedBuffer.length)
        return false;
    return timingSafeEqual(expectedBuffer, receivedBuffer);
}
//# sourceMappingURL=signature.js.map