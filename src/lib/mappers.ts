import type { MercadoPagoApiPayment, MercadoPagoPayment } from '../types.js'
import { amountsMatch } from './amounts.js'
import { normalizeStatus } from './status.js'

export function toIsoString(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) return undefined
  return value
}

export function getPaymentId(payment: MercadoPagoApiPayment): string | undefined {
  if (payment.id === undefined || payment.id === null) return undefined
  return String(payment.id)
}

export function getPaymentStatus(payment: MercadoPagoApiPayment): MercadoPagoPayment['status'] {
  return normalizeStatus(payment.status)
}

export function getRefundedAmount(payment: MercadoPagoApiPayment): number {
  if (typeof payment.transaction_amount_refunded === 'number') {
    return payment.transaction_amount_refunded
  }

  if (Array.isArray(payment.refunds)) {
    return payment.refunds.reduce((total, refund) => {
      return total + (typeof refund.amount === 'number' ? refund.amount : 0)
    }, 0)
  }

  return 0
}

export function getTransactionDetails(payment: MercadoPagoApiPayment): {
  netReceivedAmount?: number
  totalPaidAmount?: number
} {
  const details = payment.transaction_details
  if (!details || typeof details !== 'object') return {}

  const value = details as Record<string, unknown>
  return {
    netReceivedAmount:
      typeof value.net_received_amount === 'number' ? value.net_received_amount : undefined,
    totalPaidAmount:
      typeof value.total_paid_amount === 'number' ? value.total_paid_amount : undefined,
  }
}

export function mapPayer(payment: MercadoPagoApiPayment): {
  payerEmail?: string
  payerName?: string
} {
  const payer = payment.payer
  if (!payer) return {}

  const name = [payer.first_name, payer.last_name].filter(Boolean).join(' ').trim()
  return {
    payerEmail: payer.email,
    payerName: name || undefined,
  }
}

export function mapRefunds(payment: MercadoPagoApiPayment): Array<{
  refundId: string
  amount: number
  status?: string
  dateCreated?: string
  raw: Record<string, unknown>
}> {
  if (!Array.isArray(payment.refunds)) return []

  return payment.refunds.map((refund) => ({
    amount: typeof refund.amount === 'number' ? refund.amount : 0,
    dateCreated: toIsoString(refund.date_created),
    raw: refund as Record<string, unknown>,
    refundId: refund.id !== undefined ? String(refund.id) : '',
    status: refund.status,
  }))
}

export function mapPaymentToDoc(
  payment: MercadoPagoApiPayment,
  previous?: MercadoPagoPayment | null,
): Record<string, unknown> {
  const status = getPaymentStatus(payment)
  const transactionAmount =
    typeof payment.transaction_amount === 'number' ? payment.transaction_amount : undefined
  const currencyId = payment.currency_id
  const expectedAmount =
    typeof previous?.expectedAmount === 'number' ? previous.expectedAmount : transactionAmount

  const amountMismatch =
    expectedAmount !== undefined &&
    transactionAmount !== undefined &&
    !amountsMatch(expectedAmount, transactionAmount)

  const currencyMismatch =
    Boolean(previous?.currencyId) &&
    Boolean(currencyId) &&
    previous?.currencyId?.toUpperCase() !== currencyId?.toUpperCase()

  const transactionDetails = getTransactionDetails(payment)
  const payer = mapPayer(payment)
  const refundedAmount = getRefundedAmount(payment)

  return {
    amountMismatch: amountMismatch || currencyMismatch,
    currencyId,
    dateApproved: toIsoString(payment.date_approved),
    dateCreated: toIsoString(payment.date_created),
    dateLastUpdated: toIsoString(payment.date_last_updated),
    dateOfExpiration: toIsoString(payment.date_of_expiration),
    description: payment.description,
    expectedAmount,
    externalReference: payment.external_reference,
    installments: payment.installments,
    lastSyncedAt: new Date().toISOString(),
    metadata: payment.metadata || previous?.metadata || undefined,
    netReceivedAmount: transactionDetails.netReceivedAmount,
    payerEmail: payer.payerEmail,
    payerName: payer.payerName,
    paymentId: getPaymentId(payment),
    paymentMethodId: payment.payment_method_id,
    paymentTypeId: payment.payment_type_id,
    raw: payment as Record<string, unknown>,
    refundedAmount,
    refunds: mapRefunds(payment),
    status,
    statusDetail: payment.status_detail,
    totalPaidAmount: transactionDetails.totalPaidAmount,
    transactionAmount,
  }
}
