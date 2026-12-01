import { randomUUID } from 'node:crypto'

import type { Payload, PayloadRequest } from 'payload'

import type {
  MercadoPagoApiPayment,
  MercadoPagoPayment,
  MercadoPagoPaymentStatus,
  MercadoPagoResolvedConfig,
  RefundPaymentInput,
  SearchPaymentsOptions,
  SyncPaymentResult,
} from '../types.js'
import { getClients } from './client.js'
import { assertConfigured } from './config.js'
import { MercadoPagoValidationError } from './errors.js'
import { getPaymentId, mapPaymentToDoc } from './mappers.js'
import { runPaymentHooks } from './hooks.js'
import { shouldApplyStatus } from './status.js'

function compact<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as T
}

async function findPaymentByPaymentId(
  payload: Payload,
  config: MercadoPagoResolvedConfig,
  paymentId: string,
): Promise<MercadoPagoPayment | null> {
  const result = await payload.find({
    collection: config.slugs.payments,
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: {
      paymentId: {
        equals: paymentId,
      },
    },
  })

  return (result.docs[0] as unknown as MercadoPagoPayment) || null
}

async function findDraftByExternalReference(
  payload: Payload,
  config: MercadoPagoResolvedConfig,
  externalReference: string,
): Promise<MercadoPagoPayment | null> {
  const result = await payload.find({
    collection: config.slugs.payments,
    depth: 0,
    limit: 10,
    overrideAccess: true,
    sort: '-createdAt',
    where: {
      externalReference: {
        equals: externalReference,
      },
    },
  })

  const candidates = result.docs as unknown as MercadoPagoPayment[]
  return (
    candidates.find((candidate) => !candidate.paymentId) ||
    candidates.find((candidate) => candidate.status === 'created' || candidate.status === 'pending') ||
    null
  )
}

async function findExistingPayment(
  args: {
    externalReference?: string
    mpPayment: MercadoPagoApiPayment
    payload: Payload
    config: MercadoPagoResolvedConfig
  },
): Promise<MercadoPagoPayment | null> {
  const { config, externalReference, mpPayment, payload } = args
  const paymentId = getPaymentId(mpPayment)

  if (paymentId) {
    const byPaymentId = await findPaymentByPaymentId(payload, config, paymentId)
    if (byPaymentId) return byPaymentId
  }

  if (externalReference) {
    return findDraftByExternalReference(payload, config, externalReference)
  }

  return null
}

export async function upsertPaymentFromApi(args: {
  config: MercadoPagoResolvedConfig
  mpPayment: MercadoPagoApiPayment
  payload: Payload
  req?: PayloadRequest
  runHooks?: boolean
}): Promise<SyncPaymentResult> {
  const { config, mpPayment, payload, req, runHooks = true } = args
  const paymentId = getPaymentId(mpPayment)

  if (!paymentId) {
    throw new MercadoPagoValidationError('Mercado Pago returned a payment without an id.')
  }

  const externalReference =
    (typeof mpPayment.external_reference === 'string' && mpPayment.external_reference) ||
    undefined

  const existing = await findExistingPayment({
    config,
    externalReference,
    mpPayment,
    payload,
  })

  if (!existing && !externalReference) {
    throw new MercadoPagoValidationError(
      `Payment ${paymentId} has no external_reference and no matching local payment.`,
    )
  }

  const previousStatus = existing?.status
  const mapped = mapPaymentToDoc(mpPayment, existing)
  const incomingStatus = (mapped.status as MercadoPagoPaymentStatus) || 'unknown'
  const acceptedStatus =
    previousStatus && !shouldApplyStatus(previousStatus, incomingStatus)
      ? previousStatus
      : incomingStatus

  const data = compact({
    ...mapped,
    externalReference: externalReference || existing?.externalReference,
    paymentId,
    preferenceId: existing?.preferenceId,
    status: acceptedStatus,
  })

  let saved: MercadoPagoPayment
  let created = false

  if (existing) {
    const updated = await payload.update({
      collection: config.slugs.payments,
      id: existing.id,
      data,
      overrideAccess: true,
    })
    saved = updated as unknown as MercadoPagoPayment
  } else {
    const doc = await payload.create({
      collection: config.slugs.payments,
      data,
      overrideAccess: true,
    })
    created = true
    saved = doc as unknown as MercadoPagoPayment
  }

  if (runHooks) {
    await runPaymentHooks({
      config,
      created,
      mpPayment,
      payload,
      payment: saved,
      previousStatus,
      req,
    })
  }

  return {
    amountMismatch: Boolean(saved.amountMismatch),
    mpPayment,
    payment: saved,
    previousStatus,
    statusChanged: previousStatus !== saved.status,
  }
}

export async function getPaymentFromApi(args: {
  config: MercadoPagoResolvedConfig
  paymentId: string
}): Promise<MercadoPagoApiPayment> {
  assertConfigured(args.config)
  const clients = getClients(args.config)
  return (await clients.payment.get({ id: args.paymentId })) as unknown as MercadoPagoApiPayment
}

export async function syncPayment(args: {
  config: MercadoPagoResolvedConfig
  paymentId: string
  payload: Payload
  req?: PayloadRequest
  runHooks?: boolean
}): Promise<SyncPaymentResult> {
  const mpPayment = await getPaymentFromApi({
    config: args.config,
    paymentId: args.paymentId,
  })

  return upsertPaymentFromApi({
    config: args.config,
    mpPayment,
    payload: args.payload,
    req: args.req,
    runHooks: args.runHooks,
  })
}

export async function searchPayments(args: {
  config: MercadoPagoResolvedConfig
  options: SearchPaymentsOptions
}): Promise<MercadoPagoApiPayment[]> {
  assertConfigured(args.config)
  const clients = getClients(args.config)
  const result = await clients.payment.search({
    options: {
      criteria: 'desc',
      external_reference: args.options.externalReference,
      limit: Math.min(Math.max(args.options.limit || 10, 1), 50),
      sort: 'date_created',
    },
  })

  return (result.results || []) as unknown as MercadoPagoApiPayment[]
}

export async function syncPaymentByExternalReference(args: {
  config: MercadoPagoResolvedConfig
  externalReference: string
  payload: Payload
  req?: PayloadRequest
  limit?: number
  runHooks?: boolean
}): Promise<SyncPaymentResult> {
  const searchResults = await searchPayments({
    config: args.config,
    options: {
      externalReference: args.externalReference,
      limit: args.limit || 10,
    },
  })

  if (searchResults.length === 0) {
    throw new MercadoPagoValidationError(
      `No Mercado Pago payments found for external_reference ${args.externalReference}.`,
    )
  }

  const results: SyncPaymentResult[] = []

  for (const searchResult of searchResults) {
    const paymentId = getPaymentId(searchResult)
    if (!paymentId) continue

    const mpPayment = await getPaymentFromApi({
      config: args.config,
      paymentId,
    })

    results.push(
      await upsertPaymentFromApi({
        config: args.config,
        mpPayment,
        payload: args.payload,
        req: args.req,
        runHooks: args.runHooks,
      }),
    )
  }

  if (results.length === 0) {
    throw new MercadoPagoValidationError(
      `Mercado Pago did not return a usable payment for external_reference ${args.externalReference}.`,
    )
  }

  const approved = results.find((result) => result.payment.status === 'approved')
  return approved || results[0]
}

export async function refundPayment(args: {
  config: MercadoPagoResolvedConfig
  input: RefundPaymentInput
  payload: Payload
  req?: PayloadRequest
}): Promise<{
  payment: MercadoPagoPayment
  paymentResult: SyncPaymentResult
  refund: Record<string, unknown>
}> {
  const { config, input, payload, req } = args
  assertConfigured(config)

  const mpPayment = await getPaymentFromApi({ config, paymentId: input.paymentId })
  const paymentDoc = await findPaymentByPaymentId(payload, config, input.paymentId)

  if (!paymentDoc) {
    throw new MercadoPagoValidationError(
      `No local payment found for Mercado Pago payment ${input.paymentId}.`,
    )
  }

  const status = (mpPayment.status || '').toLowerCase()
  if (status !== 'approved' && status !== 'authorized') {
    throw new MercadoPagoValidationError(
      `Payment ${input.paymentId} cannot be refunded because its status is ${status || 'unknown'}.`,
    )
  }

  const transactionAmount =
    typeof mpPayment.transaction_amount === 'number' ? mpPayment.transaction_amount : 0
  const refundedAmount =
    typeof mpPayment.transaction_amount_refunded === 'number'
      ? mpPayment.transaction_amount_refunded
      : 0
  const available = Math.max(0, transactionAmount - refundedAmount)

  if (available <= 0) {
    throw new MercadoPagoValidationError('This payment has already been fully refunded.')
  }

  if (input.amount !== undefined) {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new MercadoPagoValidationError('Refund amount must be greater than zero.')
    }
    if (input.amount - available > 0.009) {
      throw new MercadoPagoValidationError(
        `Refund amount ${input.amount} exceeds the available amount ${available}.`,
      )
    }
  }

  const clients = getClients(config)
  const requestOptions = {
    idempotencyKey: input.idempotencyKey || randomUUID(),
  }

  const refund = input.amount
    ? await clients.refund.create({
        body: { amount: input.amount },
        payment_id: input.paymentId,
        requestOptions,
      })
    : await clients.refund.total({
        payment_id: input.paymentId,
        requestOptions,
      })

  const updatedMpPayment = await getPaymentFromApi({ config, paymentId: input.paymentId })
  const paymentResult = await upsertPaymentFromApi({
    config,
    mpPayment: updatedMpPayment,
    payload,
    req,
  })

  return {
    payment: paymentResult.payment,
    paymentResult,
    refund: refund as unknown as Record<string, unknown>,
  }
}

export async function cancelPayment(args: {
  config: MercadoPagoResolvedConfig
  paymentId: string
  payload: Payload
  req?: PayloadRequest
}): Promise<SyncPaymentResult> {
  const { config, paymentId, payload, req } = args
  assertConfigured(config)

  const mpPayment = await getPaymentFromApi({ config, paymentId })
  const status = (mpPayment.status || '').toLowerCase()
  if (status === 'approved' || status === 'refunded' || status === 'charged_back') {
    throw new MercadoPagoValidationError(
      `Payment ${paymentId} cannot be cancelled because its status is ${status}.`,
    )
  }

  const clients = getClients(config)
  await clients.payment.cancel({ id: paymentId })

  const updatedMpPayment = await getPaymentFromApi({ config, paymentId })
  return upsertPaymentFromApi({
    config,
    mpPayment: updatedMpPayment,
    payload,
    req,
  })
}
