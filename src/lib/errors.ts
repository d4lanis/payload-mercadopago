export class MercadoPagoError extends Error {
  code: string
  status?: number
  cause?: unknown

  constructor(message: string, options?: { code?: string; status?: number; cause?: unknown }) {
    super(message)
    this.name = 'MercadoPagoError'
    this.code = options?.code || 'MERCADOPAGO_ERROR'
    this.status = options?.status
    this.cause = options?.cause
  }
}

export class MercadoPagoNotConfiguredError extends MercadoPagoError {
  constructor(message = 'Mercado Pago is not configured. Set MP_ACCESS_TOKEN.') {
    super(message, { code: 'MERCADOPAGO_NOT_CONFIGURED' })
    this.name = 'MercadoPagoNotConfiguredError'
  }
}

export class MercadoPagoValidationError extends MercadoPagoError {
  constructor(message: string) {
    super(message, { code: 'MERCADOPAGO_VALIDATION_ERROR' })
    this.name = 'MercadoPagoValidationError'
  }
}
