import { createHash } from 'node:crypto'

import type { PayloadRequest } from 'payload'

import type { MercadoPagoResolvedConfig } from '../types.js'
import { getClients } from './client.js'
import { syncPayment, upsertPaymentFromApi } from './payments.js'
import { verifyWebhookSignature } from './signature.js'

type ParsedWebhook = {
  action?: string
  body: Record<string, unknown>
  dataId?: string
  eventId: string
  liveMode?: boolean
  rawBody: string
  type: string
}

function queryValue(req: PayloadRequest, key: string): string | undefined {
  const query = req.query as Record<string, unknown> | undefined
  const value = query?.[key]
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : undefined
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return undefined
}

function queryNestedValue(req: PayloadRequest, key: string, nestedKey: string): string | undefined {
  const query = req.query as Record<string, unknown> | undefined
  const value = query?.[key]
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const nested = (value as Record<string, unknown>)[nestedKey]
  return typeof nested === 'string' || typeof nested === 'number' ? String(nested) : undefined
}

function stringValue(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  if (typeof value === 'number') return String(value)
  return undefined
}

function extractResourceId(resource: unknown): string | undefined {
  const value = stringValue(resource)
  if (!value) return undefined

  try {
    const url = new URL(value)
    const segments = url.pathname.split('/').filter(Boolean)
    return segments.at(-1)
  } catch {
    const segments = value.split('/').filter(Boolean)
    return segments.at(-1)
  }
}

async function parseBody(req: PayloadRequest): Promise<{
  body: Record<string, unknown>
  rawBody: string
}> {
  let rawBody = ''
  try {
    rawBody = (await req.text?.()) || ''
  } catch {
    rawBody = ''
  }

  if (!rawBody) return { body: {}, rawBody }

  const contentType = req.headers.get('content-type') || ''
  try {
    if (contentType.includes('application/x-www-form-urlencoded')) {
      return {
        body: Object.fromEntries(new URLSearchParams(rawBody)),
        rawBody,
      }
    }

    const parsed = JSON.parse(rawBody) as unknown
    return {
      body: parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {},
      rawBody,
    }
  } catch {
    return { body: {}, rawBody }
  }
}

export async function parseWebhook(req: PayloadRequest): Promise<ParsedWebhook> {
  const { body, rawBody } = await parseBody(req)

  const queryType = queryValue(req, 'type') || queryValue(req, 'topic')
  const bodyType = stringValue(body.type) || stringValue(body.topic)
  const action = stringValue(body.action)
  const actionType = action?.split('.')[0]
  const resource = stringValue(body.resource)

  let type = (queryType || bodyType || actionType || '').toLowerCase()
  if (!type && resource?.includes('/payments/')) type = 'payment'
  if (!type && resource?.includes('/merchant_orders/')) type = 'merchant_order'

  const data = body.data
  const bodyDataId =
    data && typeof data === 'object' && !Array.isArray(data)
      ? stringValue((data as Record<string, unknown>).id)
      : stringValue(data)

  const dataId =
    queryValue(req, 'data.id') ||
    queryNestedValue(req, 'data', 'id') ||
    queryValue(req, 'id') ||
    bodyDataId ||
    extractResourceId(resource)

  const notificationId = stringValue(body.id)
  const eventId =
    notificationId ||
    createHash('sha256')
      .update(rawBody || `${type}:${dataId || ''}:${action || ''}`)
      .digest('hex')

  return {
    action,
    body,
    dataId,
    eventId,
    liveMode: body.live_mode === true,
    rawBody,
    type: type || 'unknown',
  }
}

export async function handleMercadoPagoWebhook(args: {
  config: MercadoPagoResolvedConfig
  req: PayloadRequest
}): Promise<Response> {
  const { config, req } = args
  const payload = req.payload
  const parsed = await parseWebhook(req)
  const eventsCollection = config.slugs.events

  let eventDoc: Record<string, unknown> | null = null
  try {
    const existing = await payload.find({
      collection: eventsCollection,
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: {
        eventId: {
          equals: parsed.eventId,
        },
      },
    })
    eventDoc = (existing.docs[0] as unknown as Record<string, unknown>) || null
  } catch {
    eventDoc = null
  }

  if (eventDoc?.processed === true) {
    return Response.json({ duplicate: true, received: true })
  }

  const signatureValid = config.webhookSecret
    ? verifyWebhookSignature({
        dataId: parsed.dataId,
        secret: config.webhookSecret,
        xRequestId: req.headers.get('x-request-id'),
        xSignature: req.headers.get('x-signature'),
      })
    : false

  const baseEventData = {
    action: parsed.action,
    attempts: Number(eventDoc?.attempts || 0) + 1,
    dataId: parsed.dataId,
    eventId: parsed.eventId,
    liveMode: parsed.liveMode,
    payload: parsed.body,
    receivedAt: new Date().toISOString(),
    signatureValid,
    type: parsed.type,
  }

  const savedEvent = eventDoc
    ? ((await payload.update({
        collection: eventsCollection,
        id: eventDoc.id as string | number,
        data: baseEventData,
        overrideAccess: true,
      })) as unknown as Record<string, unknown>)
    : ((await payload.create({
        collection: eventsCollection,
        data: {
          ...baseEventData,
          processed: false,
        },
        overrideAccess: true,
      })) as unknown as Record<string, unknown>)

  const eventId = savedEvent.id as string | number

  const markFailed = async (message: string, status: number): Promise<Response> => {
    await payload.update({
      collection: eventsCollection,
      id: eventId,
      data: {
        processingError: message,
      },
      overrideAccess: true,
    })

    return Response.json({ error: message, received: false }, { status })
  }

  if (config.webhookSecret && !signatureValid) {
    return markFailed('Invalid Mercado Pago webhook signature.', 401)
  }

  if (!config.webhookSecret && !config.allowUnsignedWebhooks) {
    return markFailed(
      'MP_WEBHOOK_SECRET is not configured. Webhooks are rejected unless allowUnsignedWebhooks is true.',
      503,
    )
  }

  if (parsed.type === 'unknown') {
    await payload.update({
      collection: eventsCollection,
      id: eventId,
      data: {
        processed: true,
        processedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })
    return Response.json({ ignored: true, received: true })
  }

  if (!parsed.dataId) {
    return markFailed(`Webhook ${parsed.type} did not include a data id.`, 400)
  }

  try {
    if (parsed.type === 'payment') {
      const result = await syncPayment({
        config,
        paymentId: parsed.dataId,
        payload,
        req,
      })

      if (result.amountMismatch) {
        await payload.update({
          collection: eventsCollection,
          id: eventId,
          data: {
            processingError: 'Payment amount does not match the expected preference amount.',
          },
          overrideAccess: true,
        })
      }
    }

    if (parsed.type === 'merchant_order') {
      const clients = getClients(config)
      const order = (await clients.merchantOrder.get({
        merchantOrderId: parsed.dataId,
      })) as unknown as {
        payments?: Array<{ id?: string | number; status?: string }>
      }

      for (const payment of order.payments || []) {
        if (payment.id === undefined || payment.id === null) continue
        const mpPayment = await clients.payment.get({ id: payment.id })
        await upsertPaymentFromApi({
          config,
          mpPayment: mpPayment as never,
          payload,
          req,
        })
      }
    }

    await payload.update({
      collection: eventsCollection,
      id: eventId,
      data: {
        processed: true,
        processedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })

    return Response.json({ received: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown webhook processing error.'
    payload.logger.error(`Mercado Pago webhook ${parsed.eventId} failed: ${message}`)
    return markFailed(message, 500)
  }
}
