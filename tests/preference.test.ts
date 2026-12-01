import { describe, expect, it } from 'vitest'

import type { MercadoPagoResolvedConfig } from '../src/types.js'
import { buildPreferenceBody } from '../src/lib/preferences.js'

const config: MercadoPagoResolvedConfig = {
  accessAdmin: () => true,
  accessToken: 'TEST-token',
  adminGroup: 'Pagos',
  allowUnsignedWebhooks: false,
  checkout: {
    autoReturn: 'approved',
    binaryMode: false,
    excludedPaymentMethods: [],
    excludedPaymentTypes: [],
    expirationMinutes: 30,
    maxInstallments: 12,
    notificationUrl: 'https://shop.example.com/api/mercadopago/webhook',
    paymentMethods: {
      accountMoney: true,
      bankTransfer: true,
      creditCard: true,
      debitCard: true,
      ticket: true,
    },
    statementDescriptor: 'MESA',
  },
  enabled: true,
  endpoints: {
    reconcilePath: '/mercadopago/reconcile',
    refundPath: '/mercadopago/refund',
    statusPath: '/mercadopago/status',
    syncPath: '/mercadopago/sync',
    webhookPath: '/mercadopago/webhook',
  },
  environment: 'sandbox',
  hooks: {},
  slugs: {
    events: 'mercadopago-events',
    payments: 'mercadopago-payments',
    settings: null,
  },
}

const backUrls = {
  failure: 'https://shop.example.com/checkout?canceled=1',
  pending: 'https://shop.example.com/pedido/1?status=pending',
  success: 'https://shop.example.com/pedido/1?status=approved',
}

describe('Checkout Pro preference body', () => {
  it('builds a complete preference and maps snake_case fields', () => {
    const body = buildPreferenceBody(
      {
        backUrls,
        externalReference: 'order-1',
        items: [
          {
            description: 'Pedido de prueba',
            quantity: 2,
            title: 'Taco',
            unitPrice: 35.5,
          },
        ],
        payer: {
          email: 'buyer@example.com',
          identification: { number: '1234567890', type: 'DNI' },
          name: 'Ada',
          surname: 'Lovelace',
        },
      },
      config,
    )

    expect(body.auto_return).toBe('approved')
    expect(body.external_reference).toBe('order-1')
    expect(body.notification_url).toBe(
      'https://shop.example.com/api/mercadopago/webhook',
    )
    expect(body.statement_descriptor).toBe('MESA')
    expect(body.expires).toBe(true)
    expect(body.items).toEqual([
      expect.objectContaining({
        currency_id: 'MXN',
        quantity: 2,
        title: 'Taco',
        unit_price: 35.5,
      }),
    ])
    expect(body.payer).toEqual(
      expect.objectContaining({
        email: 'buyer@example.com',
        name: 'Ada',
        surname: 'Lovelace',
      }),
    )
  })

  it('omits auto_return when the success URL is not HTTPS', () => {
    const body = buildPreferenceBody(
      {
        backUrls: {
          failure: 'http://localhost:3000/checkout',
          pending: 'http://localhost:3000/pedido/1',
          success: 'http://localhost:3000/pedido/1',
        },
        externalReference: 'order-2',
        items: [{ quantity: 1, title: 'Agua', unitPrice: 20 }],
      },
      config,
    )

    expect(body.auto_return).toBeUndefined()
  })

  it('omits an insecure notification URL', () => {
    const body = buildPreferenceBody(
      {
        backUrls,
        externalReference: 'order-3',
        items: [{ quantity: 1, title: 'Agua', unitPrice: 20 }],
      },
      {
        ...config,
        checkout: {
          ...config.checkout,
          notificationUrl: 'http://localhost:3000/api/mercadopago/webhook',
        },
      },
    )

    expect(body.notification_url).toBeUndefined()
  })

  it('translates disabled payment methods to excluded types', () => {
    const body = buildPreferenceBody(
      {
        backUrls,
        externalReference: 'order-4',
        items: [{ quantity: 1, title: 'Agua', unitPrice: 20 }],
        paymentMethods: {
          accountMoney: false,
          ticket: false,
        },
      },
      config,
    )

    expect(body.payment_methods).toEqual(
      expect.objectContaining({
        excluded_payment_types: expect.arrayContaining([
          { id: 'account_money' },
          { id: 'ticket' },
        ]),
      }),
    )
  })

  it('rejects an amount that does not match the preference total', () => {
    expect(() =>
      buildPreferenceBody(
        {
          backUrls,
          expectedAmount: 999,
          externalReference: 'order-5',
          items: [{ quantity: 1, title: 'Agua', unitPrice: 20 }],
        },
        config,
      ),
    ).toThrow(/does not match/)
  })
})
