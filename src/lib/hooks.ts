import type { Payload, PayloadRequest } from 'payload'

import type {
  MercadoPagoApiPayment,
  MercadoPagoPayment,
  MercadoPagoPaymentStatus,
  MercadoPagoResolvedConfig,
} from '../types.js'

export async function runPaymentHooks(args: {
  config: MercadoPagoResolvedConfig
  created: boolean
  mpPayment: MercadoPagoApiPayment
  payload: Payload
  payment: MercadoPagoPayment
  previousStatus?: MercadoPagoPaymentStatus
  req?: PayloadRequest
}): Promise<void> {
  const { config, created, mpPayment, payload, payment, previousStatus, req } = args
  const hooks = config.hooks
  const hookArgs = { mpPayment, payload, payment, previousStatus, req }

  if (created && hooks.onPaymentCreated) {
    await hooks.onPaymentCreated(hookArgs)
  }

  if (hooks.onPaymentUpdated) {
    await hooks.onPaymentUpdated(hookArgs)
  }

  if (previousStatus === payment.status) return

  if (payment.status === 'approved' && hooks.onPaymentApproved) {
    await hooks.onPaymentApproved(hookArgs)
  }

  if (
    (payment.status === 'pending' || payment.status === 'in_process') &&
    hooks.onPaymentPending
  ) {
    await hooks.onPaymentPending(hookArgs)
  }

  if (payment.status === 'rejected' && hooks.onPaymentRejected) {
    await hooks.onPaymentRejected(hookArgs)
  }

  if (
    (payment.status === 'refunded' || payment.status === 'charged_back') &&
    hooks.onPaymentRefunded
  ) {
    await hooks.onPaymentRefunded(hookArgs)
  }
}
