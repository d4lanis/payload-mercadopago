import { describe, expect, it } from 'vitest'

import type { MercadoPagoApiPayment, MercadoPagoPayment } from '../src/types.js'
import { mapPaymentToDoc } from '../src/lib/mappers.js'

const previous: MercadoPagoPayment = {
  currencyId: 'MXN',
  expectedAmount: 100,
  externalReference: 'order-1',
  id: 1,
  status: 'pending',
}

const payment: MercadoPagoApiPayment = {
  currency_id: 'MXN',
  date_approved: '2026-01-01T00:00:00.000Z',
  external_reference: 'order-1',
  id: 123,
  installments: 3,
  payer: {
    email: 'buyer@example.com',
    first_name: 'Ada',
    last_name: 'Lovelace',
  },
  payment_method_id: 'visa',
  payment_type_id: 'credit_card',
  refunds: [
    {
      amount: 25,
      date_created: '2026-01-02T00:00:00.000Z',
      id: 77,
      status: 'approved',
    },
  ],
  status: 'refunded',
  status_detail: 'refunded',
  transaction_amount: 100,
  transaction_amount_refunded: 25,
  transaction_details: {
    net_received_amount: 90,
    total_paid_amount: 100,
  },
}

describe('payment mappers', () => {
  it('maps the Mercado Pago response to the local document', () => {
    const mapped = mapPaymentToDoc(payment, previous)

    expect(mapped.paymentId).toBe('123')
    expect(mapped.status).toBe('refunded')
    expect(mapped.statusDetail).toBe('refunded')
    expect(mapped.paymentMethodId).toBe('visa')
    expect(mapped.installments).toBe(3)
    expect(mapped.payerEmail).toBe('buyer@example.com')
    expect(mapped.payerName).toBe('Ada Lovelace')
    expect(mapped.refundedAmount).toBe(25)
    expect(mapped.netReceivedAmount).toBe(90)
    expect(mapped.amountMismatch).toBe(false)
    expect(mapped.refunds).toEqual([
      expect.objectContaining({ amount: 25, refundId: '77', status: 'approved' }),
    ])
  })

  it('flags an amount mismatch against the expected amount', () => {
    const mapped = mapPaymentToDoc(
      {
        ...payment,
        transaction_amount: 90,
      },
      previous,
    )

    expect(mapped.amountMismatch).toBe(true)
  })

  it('flags a currency mismatch', () => {
    const mapped = mapPaymentToDoc(
      {
        ...payment,
        currency_id: 'ARS',
      },
      previous,
    )

    expect(mapped.amountMismatch).toBe(true)
  })
})
