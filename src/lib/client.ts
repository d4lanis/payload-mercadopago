import {
  MercadoPagoConfig,
  MerchantOrder,
  Payment,
  PaymentRefund,
  Preference,
} from 'mercadopago'

import type { MercadoPagoResolvedConfig } from '../types.js'
import { assertConfigured } from './config.js'

export type MercadoPagoClients = {
  config: MercadoPagoConfig
  merchantOrder: MerchantOrder
  payment: Payment
  preference: Preference
  refund: PaymentRefund
}

const clientCache = new Map<string, MercadoPagoConfig>()

export function getSdkConfig(config: MercadoPagoResolvedConfig): MercadoPagoConfig {
  assertConfigured(config)

  const token = config.accessToken
  const cached = clientCache.get(token)
  if (cached) return cached

  const sdkConfig = new MercadoPagoConfig({
    accessToken: token,
    options: {
      timeout: 15_000,
    },
  })

  clientCache.set(token, sdkConfig)
  return sdkConfig
}

export function getClients(config: MercadoPagoResolvedConfig): MercadoPagoClients {
  const sdkConfig = getSdkConfig(config)

  return {
    config: sdkConfig,
    merchantOrder: new MerchantOrder(sdkConfig),
    payment: new Payment(sdkConfig),
    preference: new Preference(sdkConfig),
    refund: new PaymentRefund(sdkConfig),
  }
}
