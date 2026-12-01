import type { Access, Payload } from 'payload'

import type {
  MercadoPagoAutoReturn,
  MercadoPagoCheckoutConfig,
  MercadoPagoEndpointConfig,
  MercadoPagoEnvironment,
  MercadoPagoPluginConfig,
  MercadoPagoResolvedConfig,
} from '../types.js'
import { MercadoPagoNotConfiguredError } from './errors.js'

export const DEFAULT_PAYMENTS_SLUG = 'mercadopago-payments'
export const DEFAULT_EVENTS_SLUG = 'mercadopago-events'
export const DEFAULT_SETTINGS_SLUG = 'mercadopago-settings'

export const DEFAULT_ENDPOINTS: MercadoPagoEndpointConfig = {
  webhookPath: '/mercadopago/webhook',
  refundPath: '/mercadopago/refund',
  syncPath: '/mercadopago/sync',
  reconcilePath: '/mercadopago/reconcile',
  statusPath: '/mercadopago/status',
}

const DEFAULT_CHECKOUT: MercadoPagoCheckoutConfig = {
  statementDescriptor: 'PAYLOAD',
  maxInstallments: 12,
  binaryMode: false,
  autoReturn: 'approved',
  expirationMinutes: 30,
  paymentMethods: {
    creditCard: true,
    debitCard: true,
    ticket: true,
    bankTransfer: true,
    accountMoney: true,
  },
  excludedPaymentTypes: [],
  excludedPaymentMethods: [],
}

export const defaultAdminAccess: Access = ({ req }) => Boolean(req.user)

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined
}

function numberValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function autoReturnValue(value: unknown, fallback: MercadoPagoAutoReturn): MercadoPagoAutoReturn {
  if (value === false || value === 'none') return false
  if (value === 'approved' || value === 'all') return value
  return fallback
}

function environmentValue(
  configured: MercadoPagoEnvironment | undefined,
  accessToken: string | undefined,
): MercadoPagoEnvironment {
  if (configured === 'sandbox' || configured === 'production') return configured

  const envValue = process.env.MP_ENVIRONMENT
  if (envValue === 'sandbox' || envValue === 'production') return envValue

  return accessToken?.startsWith('TEST-') ? 'sandbox' : 'production'
}

function mergePaymentMethods(
  pluginValue: MercadoPagoCheckoutConfig['paymentMethods'] | undefined,
  settingsValue: MercadoPagoCheckoutConfig['paymentMethods'] | undefined,
): MercadoPagoCheckoutConfig['paymentMethods'] {
  return {
    ...DEFAULT_CHECKOUT.paymentMethods,
    ...(settingsValue || {}),
    ...(pluginValue || {}),
  }
}

export async function readMercadoPagoSettings(
  payload: Payload,
  slug: string | null,
): Promise<Record<string, unknown> | null> {
  if (!slug) return null

  try {
    const settings = await payload.findGlobal({
      slug,
      depth: 0,
      overrideAccess: true,
    })
    return (settings as Record<string, unknown>) || null
  } catch {
    // The global may not exist yet while a migration is pending. Defaults are safe.
    return null
  }
}

export function computeWebhookUrl(payload: Payload, webhookPath: string): string | undefined {
  const serverURL =
    stringValue(payload.config.serverURL) ||
    stringValue(process.env.SERVER_URL) ||
    stringValue(process.env.NEXT_PUBLIC_SERVER_URL)

  if (!serverURL) return undefined

  const apiRoute = stringValue(payload.config.routes?.api) || '/api'
  return `${serverURL.replace(/\/$/, '')}${apiRoute.startsWith('/') ? apiRoute : `/${apiRoute}`}${webhookPath}`
}

export async function resolveConfig(
  payload: Payload,
  pluginConfig: MercadoPagoPluginConfig = {},
): Promise<MercadoPagoResolvedConfig> {
  const accessToken = stringValue(pluginConfig.accessToken) || stringValue(process.env.MP_ACCESS_TOKEN)
  const publicKey = stringValue(pluginConfig.publicKey) || stringValue(process.env.MP_PUBLIC_KEY)
  const webhookSecret =
    stringValue(pluginConfig.webhookSecret) || stringValue(process.env.MP_WEBHOOK_SECRET)

  const endpoints: MercadoPagoEndpointConfig = {
    ...DEFAULT_ENDPOINTS,
    ...(pluginConfig.endpoints || {}),
  }

  const slugs = {
    payments: pluginConfig.collections?.payments === false
      ? DEFAULT_PAYMENTS_SLUG
      : pluginConfig.collections?.payments || DEFAULT_PAYMENTS_SLUG,
    events: pluginConfig.collections?.events === false
      ? DEFAULT_EVENTS_SLUG
      : pluginConfig.collections?.events || DEFAULT_EVENTS_SLUG,
    settings: pluginConfig.globals?.settings === false
      ? null
      : pluginConfig.globals?.settings || DEFAULT_SETTINGS_SLUG,
  }

  const settings = await readMercadoPagoSettings(payload, slugs.settings)

  const settingsPaymentMethods =
    settings?.paymentMethods && typeof settings.paymentMethods === 'object'
      ? (settings.paymentMethods as MercadoPagoCheckoutConfig['paymentMethods'])
      : undefined

  const checkout: MercadoPagoCheckoutConfig = {
    autoReturn: autoReturnValue(
      pluginConfig.checkout?.autoReturn ?? settings?.autoReturn,
      DEFAULT_CHECKOUT.autoReturn,
    ),
    binaryMode: booleanValue(
      pluginConfig.checkout?.binaryMode ?? settings?.binaryMode,
      DEFAULT_CHECKOUT.binaryMode,
    ),
    excludedPaymentMethods:
      pluginConfig.checkout?.excludedPaymentMethods || DEFAULT_CHECKOUT.excludedPaymentMethods,
    excludedPaymentTypes:
      pluginConfig.checkout?.excludedPaymentTypes || DEFAULT_CHECKOUT.excludedPaymentTypes,
    expirationMinutes: numberValue(
      pluginConfig.checkout?.expirationMinutes ?? settings?.expirationMinutes,
      DEFAULT_CHECKOUT.expirationMinutes,
    ),
    maxInstallments: numberValue(
      pluginConfig.checkout?.maxInstallments ?? settings?.maxInstallments,
      DEFAULT_CHECKOUT.maxInstallments,
    ),
    notificationUrl:
      stringValue(pluginConfig.checkout?.notificationUrl) ||
      stringValue(settings?.notificationUrl) ||
      stringValue(process.env.MP_NOTIFICATION_URL) ||
      computeWebhookUrl(payload, endpoints.webhookPath),
    paymentMethods: mergePaymentMethods(pluginConfig.checkout?.paymentMethods, settingsPaymentMethods),
    statementDescriptor:
      stringValue(pluginConfig.checkout?.statementDescriptor) ||
      stringValue(settings?.statementDescriptor) ||
      stringValue(process.env.MP_STATEMENT_DESCRIPTOR) ||
      DEFAULT_CHECKOUT.statementDescriptor,
  }

  return {
    accessToken,
    accessAdmin: pluginConfig.access?.admin || defaultAdminAccess,
    adminGroup: pluginConfig.admin?.group || 'Pagos',
    allowUnsignedWebhooks: pluginConfig.allowUnsignedWebhooks ?? false,
    checkout,
    cronSecret: stringValue(pluginConfig.cronSecret) || stringValue(process.env.MP_CRON_SECRET),
    enabled: pluginConfig.enabled ?? booleanValue(settings?.enabled, true),
    endpoints,
    environment: environmentValue(pluginConfig.environment, accessToken),
    hooks: pluginConfig.hooks || {},
    publicKey,
    slugs,
    webhookSecret,
  }
}

export function isConfigured(config: MercadoPagoResolvedConfig): boolean {
  return Boolean(config.enabled && config.accessToken)
}

export function assertConfigured(config: MercadoPagoResolvedConfig): asserts config is MercadoPagoResolvedConfig & {
  accessToken: string
} {
  if (!config.accessToken) {
    throw new MercadoPagoNotConfiguredError('Mercado Pago is not configured. Set MP_ACCESS_TOKEN.')
  }
}

export function assertEnabled(config: MercadoPagoResolvedConfig): asserts config is MercadoPagoResolvedConfig & {
  accessToken: string
} {
  assertConfigured(config)
  if (!config.enabled) {
    throw new MercadoPagoNotConfiguredError('Mercado Pago is disabled.')
  }
}
