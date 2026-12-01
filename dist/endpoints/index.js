import { timingSafeEqual } from 'node:crypto';
import { computeWebhookUrl, DEFAULT_ENDPOINTS, resolveConfig } from '../lib/config.js';
import { MercadoPagoError } from '../lib/errors.js';
import { cancelPayment, refundPayment, syncPayment, syncPaymentByExternalReference } from '../lib/payments.js';
import { handleMercadoPagoWebhook } from '../lib/webhook.js';
function errorResponse(error) {
    const message = error instanceof Error ? error.message : 'Unexpected Mercado Pago error.';
    const status = error instanceof MercadoPagoError && error.status
        ? error.status
        : typeof error?.status === 'number'
            ? (error.status)
            : 500;
    return Response.json({ error: message }, { status });
}
async function allowed(access, req) {
    const result = await access({ req });
    return result === true;
}
async function readJson(req) {
    try {
        const body = (await req.json?.());
        return body && typeof body === 'object' ? body : {};
    }
    catch {
        return {};
    }
}
function stringArg(value) {
    if (typeof value === 'string' && value.trim().length > 0)
        return value.trim();
    if (typeof value === 'number')
        return String(value);
    return undefined;
}
function numberArg(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}
function safeEqual(left, right) {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    if (leftBuffer.length !== rightBuffer.length)
        return false;
    return timingSafeEqual(leftBuffer, rightBuffer);
}
function cronAllowed(config, req) {
    if (!config.cronSecret)
        return false;
    const header = req.headers.get('x-cron-secret');
    return Boolean(header && safeEqual(header, config.cronSecret));
}
function statusPayload(config, req) {
    return {
        configured: Boolean(config.accessToken),
        enabled: config.enabled,
        environment: config.environment,
        publicKeyConfigured: Boolean(config.publicKey),
        webhookSecretConfigured: Boolean(config.webhookSecret),
        webhookUrl: computeWebhookUrl(req.payload, config.endpoints.webhookPath),
        checkout: {
            autoReturn: config.checkout.autoReturn,
            binaryMode: config.checkout.binaryMode,
            expirationMinutes: config.checkout.expirationMinutes,
            maxInstallments: config.checkout.maxInstallments,
            paymentMethods: config.checkout.paymentMethods,
        },
    };
}
export function buildEndpoints(pluginConfig) {
    const paths = {
        ...DEFAULT_ENDPOINTS,
        ...(pluginConfig.endpoints || {}),
    };
    const withConfig = async (req) => resolveConfig(req.payload, pluginConfig);
    return [
        {
            handler: async (req) => {
                const config = await withConfig(req);
                if (!config.accessToken) {
                    return Response.json({ error: 'Mercado Pago is not configured.', received: false }, { status: 503 });
                }
                return handleMercadoPagoWebhook({ config, req });
            },
            method: 'post',
            path: paths.webhookPath,
        },
        {
            handler: async (req) => {
                try {
                    const config = await withConfig(req);
                    if (!(await allowed(config.accessAdmin, req))) {
                        return Response.json({ error: 'Unauthorized' }, { status: 403 });
                    }
                    const body = await readJson(req);
                    const paymentId = stringArg(body.paymentId);
                    const amount = numberArg(body.amount);
                    const idempotencyKey = stringArg(body.idempotencyKey);
                    if (!paymentId) {
                        return Response.json({ error: 'paymentId is required.' }, { status: 400 });
                    }
                    const result = await refundPayment({
                        config,
                        input: { amount, idempotencyKey, paymentId },
                        payload: req.payload,
                        req,
                    });
                    return Response.json(result);
                }
                catch (error) {
                    return errorResponse(error);
                }
            },
            method: 'post',
            path: paths.refundPath,
        },
        {
            handler: async (req) => {
                try {
                    const config = await withConfig(req);
                    if (!(await allowed(config.accessAdmin, req))) {
                        return Response.json({ error: 'Unauthorized' }, { status: 403 });
                    }
                    const body = await readJson(req);
                    const paymentId = stringArg(body.paymentId);
                    const externalReference = stringArg(body.externalReference);
                    if (!paymentId && !externalReference) {
                        return Response.json({ error: 'paymentId or externalReference is required.' }, { status: 400 });
                    }
                    const result = paymentId
                        ? await syncPayment({ config, paymentId, payload: req.payload, req })
                        : await syncPaymentByExternalReference({
                            config,
                            externalReference: externalReference,
                            limit: numberArg(body.limit),
                            payload: req.payload,
                            req,
                        });
                    return Response.json(result);
                }
                catch (error) {
                    return errorResponse(error);
                }
            },
            method: 'post',
            path: paths.syncPath,
        },
        {
            handler: async (req) => {
                try {
                    const config = await withConfig(req);
                    const isCron = cronAllowed(config, req);
                    const isAdmin = await allowed(config.accessAdmin, req);
                    if (!isCron && !isAdmin) {
                        return Response.json({ error: 'Unauthorized' }, { status: 403 });
                    }
                    const body = await readJson(req);
                    const paymentId = stringArg(body.paymentId);
                    const externalReference = stringArg(body.externalReference);
                    if (!paymentId && !externalReference) {
                        return Response.json({ error: 'paymentId or externalReference is required.' }, { status: 400 });
                    }
                    const result = paymentId
                        ? await syncPayment({ config, paymentId, payload: req.payload, req })
                        : await syncPaymentByExternalReference({
                            config,
                            externalReference: externalReference,
                            limit: numberArg(body.limit),
                            payload: req.payload,
                            req,
                        });
                    return Response.json(result);
                }
                catch (error) {
                    return errorResponse(error);
                }
            },
            method: 'post',
            path: paths.reconcilePath,
        },
        {
            handler: async (req) => {
                try {
                    const config = await withConfig(req);
                    if (!(await allowed(config.accessAdmin, req))) {
                        return Response.json({ error: 'Unauthorized' }, { status: 403 });
                    }
                    return Response.json(statusPayload(config, req));
                }
                catch (error) {
                    return errorResponse(error);
                }
            },
            method: 'get',
            path: paths.statusPath,
        },
        {
            handler: async (req) => {
                try {
                    const config = await withConfig(req);
                    if (!(await allowed(config.accessAdmin, req))) {
                        return Response.json({ error: 'Unauthorized' }, { status: 403 });
                    }
                    const body = await readJson(req);
                    const paymentId = stringArg(body.paymentId);
                    if (!paymentId) {
                        return Response.json({ error: 'paymentId is required.' }, { status: 400 });
                    }
                    const result = await cancelPayment({
                        config,
                        paymentId,
                        payload: req.payload,
                        req,
                    });
                    return Response.json(result);
                }
                catch (error) {
                    return errorResponse(error);
                }
            },
            method: 'post',
            path: `${paths.refundPath.replace(/\/$/, '')}/cancel`,
        },
    ];
}
//# sourceMappingURL=index.js.map