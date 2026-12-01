import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createPreference: vi.fn(),
}))

vi.mock('../src/lib/client.js', () => ({
  getClients: () => ({
    preference: {
      create: mocks.createPreference,
    },
  }),
}))

import type { MercadoPagoResolvedConfig } from '../src/types.js'
import { createPreference } from '../src/lib/preferences.js'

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

describe('createPreference', () => {
  beforeEach(() => {
    mocks.createPreference.mockReset()
  })

  it('creates a draft, calls Mercado Pago and stores the sandbox init point', async () => {
    mocks.createPreference.mockResolvedValue({
      id: 'preference-1',
      init_point: 'https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=production',
      sandbox_init_point: 'https://sandbox.mercadopago.com.mx/checkout/v1/redirect?pref_id=test',
    })

    const payload = {
      create: vi.fn().mockResolvedValue({ id: 10 }),
      update: vi.fn().mockImplementation(({ data }) => ({ id: 10, ...data })),
    }

    const result = await createPreference({
      config,
      input: {
        backUrls: {
          failure: 'https://shop.example.com/checkout',
          pending: 'https://shop.example.com/pedido/10',
          success: 'https://shop.example.com/pedido/10',
        },
        externalReference: '10',
        items: [
          { quantity: 1, title: 'Comida', unitPrice: 100 },
          { quantity: 1, title: 'Envío', unitPrice: 49 },
        ],
      },
      payload: payload as never,
    })

    expect(payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'mercadopago-payments',
        data: expect.objectContaining({
          expectedAmount: 149,
          externalReference: '10',
          status: 'created',
          transactionAmount: 149,
        }),
      }),
    )

    expect(mocks.createPreference).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          external_reference: '10',
          items: expect.arrayContaining([
            expect.objectContaining({ title: 'Comida', unit_price: 100 }),
          ]),
        }),
        requestOptions: expect.objectContaining({ idempotencyKey: expect.any(String) }),
      }),
    )

    expect(result.initPoint).toBe(
      'https://sandbox.mercadopago.com.mx/checkout/v1/redirect?pref_id=test',
    )
    expect(result.preference.id).toBe('preference-1')
    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          preferenceId: 'preference-1',
        }),
      }),
    )
  })

  it('records the processing error when Mercado Pago fails', async () => {
    mocks.createPreference.mockRejectedValue(new Error('MP unavailable'))

    const payload = {
      create: vi.fn().mockResolvedValue({ id: 11 }),
      update: vi.fn().mockImplementation(({ data }) => ({ id: 11, ...data })),
    }

    await expect(
      createPreference({
        config,
        input: {
          backUrls: {
            failure: 'https://shop.example.com/checkout',
            pending: 'https://shop.example.com/pedido/11',
            success: 'https://shop.example.com/pedido/11',
          },
          externalReference: '11',
          items: [{ quantity: 1, title: 'Comida', unitPrice: 100 }],
        },
        payload: payload as never,
      }),
    ).rejects.toThrow('MP unavailable')

    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          processingError: 'MP unavailable',
        },
      }),
    )
  })
})
