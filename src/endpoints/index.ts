import { timingSafeEqual } from 'node:crypto'

import type { Access, Endpoint, PayloadRequest } from 'payload'

import type { MercadoPagoPluginConfig, MercadoPagoResolvedConfig } from '../types.js'
import { computeWebhookUrl, DEFAULT_ENDPOINTS, resolveConfig } from '../lib/config.js'
import { MercadoPagoError } from '../lib/errors.js'
import { cancelPayment, refundPayment, syncPayment, syncPaymentByExternalReference } from '../lib/payments.js'
import { handleMercadoPagoWebhook } from '../lib/webhook.js'

function errorResponse(error: unknown): Response {
  const message = error instanceof Error ? error.message : 'Unexpected Mercado Pago error.'
  const status =
    error instanceof MercadoPagoError && error.status
      ? error.status
      : typeof (error as { status?: unknown })?.status === 'number'
        ? ((error as { status: number }).status)
        : 500

  return Response.json({ error: message }, { status })
}

async function allowed(access: Access, req: PayloadRequest): Promise<boolean> {
  const result = await access({ req })
  return result === true
}

async function readJson(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    const body = (await req.json?.()) as unknown
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function stringArg(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  if (typeof value === 'number') return String(value)
  return undefined
}

function numberArg(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  if (leftBuffer.length !== rightBuffer.length) return false
  return timingSafeEqual(leftBuffer, rightBuffer)
}

function cronAllowed(config: MercadoPagoResolvedConfig, req: PayloadRequest): boolean {
  if (!config.cronSecret) return false
  const header = req.headers.get('x-cron-secret')
  return Boolean(header && safeEqual(header, config.cronSecret))
}

function statusPayload(config: MercadoPagoResolvedConfig, req: PayloadRequest) {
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
  }
}

export function buildEndpoints(pluginConfig: MercadoPagoPluginConfig): Endpoint[] {
  const paths = {
    ...DEFAULT_ENDPOINTS,
    ...(pluginConfig.endpoints || {}),
  }

  const withConfig = async (req: PayloadRequest) => resolveConfig(req.payload, pluginConfig)

  return [
    {
      handler: async (req) => {
        const config = await withConfig(req)

        if (!config.accessToken) {
          return Response.json(
            { error: 'Mercado Pago is not configured.', received: false },
            { status: 503 },
          )
        }

        return handleMercadoPagoWebhook({ config, req })
      },
      method: 'post',
      path: paths.webhookPath,
    },
    {
      handler: async (req) => {
        try {
          const config = await withConfig(req)
          if (!(await allowed(config.accessAdmin, req))) {
            return Response.json({ error: 'Unauthorized' }, { status: 403 })
          }

          const body = await readJson(req)
          const paymentId = stringArg(body.paymentId)
          const amount = numberArg(body.amount)
          const idempotencyKey = stringArg(body.idempotencyKey)

          if (!paymentId) {
            return Response.json({ error: 'paymentId is required.' }, { status: 400 })
          }

          const result = await refundPayment({
            config,
            input: { amount, idempotencyKey, paymentId },
            payload: req.payload,
            req,
          })

          return Response.json(result)
        } catch (error) {
          return errorResponse(error)
        }
      },
      method: 'post',
      path: paths.refundPath,
    },
    {
      handler: async (req) => {
        try {
          const config = await withConfig(req)
          if (!(await allowed(config.accessAdmin, req))) {
            return Response.json({ error: 'Unauthorized' }, { status: 403 })
          }

          const body = await readJson(req)
          const paymentId = stringArg(body.paymentId)
          const externalReference = stringArg(body.externalReference)

          if (!paymentId && !externalReference) {
            return Response.json(
              { error: 'paymentId or externalReference is required.' },
              { status: 400 },
            )
          }

          const result = paymentId
            ? await syncPayment({ config, paymentId, payload: req.payload, req })
            : await syncPaymentByExternalReference({
                config,
                externalReference: externalReference!,
                limit: numberArg(body.limit),
                payload: req.payload,
                req,
              })

          return Response.json(result)
        } catch (error) {
          return errorResponse(error)
        }
      },
      method: 'post',
      path: paths.syncPath,
    },
    {
      handler: async (req) => {
        try {
          const config = await withConfig(req)
          const isCron = cronAllowed(config, req)
          const isAdmin = await allowed(config.accessAdmin, req)

          if (!isCron && !isAdmin) {
            return Response.json({ error: 'Unauthorized' }, { status: 403 })
          }

          const body = await readJson(req)
          const paymentId = stringArg(body.paymentId)
          const externalReference = stringArg(body.externalReference)

          if (!paymentId && !externalReference) {
            return Response.json(
              { error: 'paymentId or externalReference is required.' },
              { status: 400 },
            )
          }

          const result = paymentId
            ? await syncPayment({ config, paymentId, payload: req.payload, req })
            : await syncPaymentByExternalReference({
                config,
                externalReference: externalReference!,
                limit: numberArg(body.limit),
                payload: req.payload,
                req,
              })

          return Response.json(result)
        } catch (error) {
          return errorResponse(error)
        }
      },
      method: 'post',
      path: paths.reconcilePath,
    },
    {
      handler: async (req) => {
        try {
          const config = await withConfig(req)
          if (!(await allowed(config.accessAdmin, req))) {
            return Response.json({ error: 'Unauthorized' }, { status: 403 })
          }

          return Response.json(statusPayload(config, req))
        } catch (error) {
          return errorResponse(error)
        }
      },
      method: 'get',
      path: paths.statusPath,
    },
    {
      handler: async (req) => {
        try {
          const config = await withConfig(req)
          if (!(await allowed(config.accessAdmin, req))) {
            return Response.json({ error: 'Unauthorized' }, { status: 403 })
          }

          const body = await readJson(req)
          const paymentId = stringArg(body.paymentId)

          if (!paymentId) {
            return Response.json({ error: 'paymentId is required.' }, { status: 400 })
          }

          const result = await cancelPayment({
            config,
            paymentId,
            payload: req.payload,
            req,
          })

          return Response.json(result)
        } catch (error) {
          return errorResponse(error)
        }
      },
      method: 'post',
      path: `${paths.refundPath.replace(/\/$/, '')}/cancel`,
    },
  ]
}
