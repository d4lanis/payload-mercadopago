# payload-mercadopago

Mercado Pago **Checkout Pro** plugin for [Payload CMS](https://payloadcms.com) 3.x.

It adds preferences, signed webhooks, payment records, refunds and reconciliation helpers to any Payload app.

## Features

- **Checkout Pro** preferences with items, payer, back URLs, expiration, installments, statement descriptor and metadata.
- **Signed webhooks** with HMAC `x-signature` validation and timing-safe comparison.
- **Idempotent webhook log** so duplicated or out-of-order events do not corrupt payment state.
- **Payments collection** with status, method, amounts, payer, refunds and raw Mercado Pago data.
- **Refunds** (full and partial) and cancellation of pending payments.
- **Reconciliation** by `payment_id` or `external_reference`, including a cron-ready endpoint.
- **Hooks** to update your own orders or business entities.
- **Admin UI** for payments, events and refunds.
- **Fail-closed security** by default when the webhook secret is missing.

Only one-time Checkout Pro payments are supported. Subscriptions, Point/QR and marketplace split payments are intentionally out of scope.

## Requirements

- Node.js 18+
- Payload CMS 3.94+
- A Mercado Pago application with test or production credentials.

## Installation

Install directly from GitHub:

```bash
pnpm add github:d4lanis/payload-mercadopago#v0.1.0
```

For local development inside another repository:

```bash
pnpm add link:../payload-mercadopago
```

## Environment variables

```env
MP_ACCESS_TOKEN=TEST-...
MP_PUBLIC_KEY=TEST-...
MP_WEBHOOK_SECRET=...
MP_ENVIRONMENT=sandbox
MP_STATEMENT_DESCRIPTOR=MESA
MP_CRON_SECRET=change-me
```

`MP_PUBLIC_KEY` is optional for Checkout Pro but useful for status displays. Secrets are never exposed to the browser.

## Payload configuration

```ts
import { mercadoPagoPlugin } from 'payload-mercadopago'
import type { MercadoPagoPluginConfig } from 'payload-mercadopago/types'

const mercadoPagoOptions: MercadoPagoPluginConfig = {
  access: {
    admin: ({ req }) => Boolean(req.user),
  },
  admin: {
    group: 'Pagos',
  },
  checkout: {
    autoReturn: 'approved',
    maxInstallments: 12,
    statementDescriptor: 'MESA',
  },
  hooks: {
    onPaymentUpdated: async ({ payment, previousStatus, payload }) => {
      // Update your order/document here.
    },
  },
}

export const config = buildConfig({
  // ...
  plugins: [mercadoPagoPlugin(mercadoPagoOptions)],
})
```

The plugin registers:

| Item | Default slug |
| --- | --- |
| Payments collection | `mercadopago-payments` |
| Webhook events collection | `mercadopago-events` |
| Settings global | `mercadopago-settings` |

You can rename them with `collections` and `globals`. The settings global stores non-secret options; credentials stay in environment variables.

## Create a Checkout Pro preference

```ts
import { createPreference, resolveConfig } from 'payload-mercadopago'

const config = await resolveConfig(payload, mercadoPagoOptions)

const { initPoint, preference, payment } = await createPreference({
  config,
  payload,
  input: {
    externalReference: String(order.id),
    expectedAmount: 290,
    items: [
      { quantity: 1, title: 'Comida', unitPrice: 241 },
      { quantity: 1, title: 'Envío', unitPrice: 49 },
    ],
    payer: {
      email: customer.email,
      name: 'Ada',
      surname: 'Lovelace',
    },
    backUrls: {
      success: 'https://shop.example.com/pedido/123?new=1',
      failure: 'https://shop.example.com/checkout?canceled=1',
      pending: 'https://shop.example.com/pedido/123?pending=1',
    },
    metadata: { orderId: String(order.id) },
  },
})

// Redirect the browser to initPoint.
```

`expectedAmount` is validated against the sum of the items. Amounts are decimals in the currency unit (for example `35.50`, not cents).

## Webhook

Point the Mercado Pago dashboard to:

```text
https://your-domain.com/api/mercadopago/webhook
```

Select `payment` and `merchant_order` notifications. Copy the webhook secret from the Mercado Pago dashboard into `MP_WEBHOOK_SECRET`.

The endpoint:

1. Validates `x-signature` with HMAC SHA-256.
2. Stores the notification in `mercadopago-events`.
3. Fetches the payment from the Mercado Pago API (never trusts the body status).
4. Updates the payment record with monotonic status transitions.
5. Runs `onPaymentCreated`, `onPaymentUpdated` and the status-specific hook.
6. Returns `200` only when processing succeeds, so Mercado Pago can retry failures.

If `MP_WEBHOOK_SECRET` is missing, webhooks are rejected unless `allowUnsignedWebhooks: true` is explicitly set for local development.

## Hooks

```ts
type MercadoPagoHooks = {
  onPaymentCreated?: (args) => Promise<void> | void
  onPaymentUpdated?: (args) => Promise<void> | void
  onPaymentApproved?: (args) => Promise<void> | void
  onPaymentPending?: (args) => Promise<void> | void
  onPaymentRejected?: (args) => Promise<void> | void
  onPaymentRefunded?: (args) => Promise<void> | void
}
```

Each hook receives `{ payment, mpPayment, previousStatus, payload, req }`.

Hooks should be idempotent: Mercado Pago can retry a webhook. If a hook throws, the event is marked as failed and Mercado Pago will retry.

## Server API

```ts
import {
  cancelPayment,
  getPaymentFromApi,
  refundPayment,
  searchPayments,
  syncPayment,
  syncPaymentByExternalReference,
  verifyWebhookSignature,
} from 'payload-mercadopago'
```

- `syncPayment({ config, paymentId, payload })`
- `syncPaymentByExternalReference({ config, externalReference, payload })`
- `refundPayment({ config, input: { paymentId, amount? }, payload })`
- `cancelPayment({ config, paymentId, payload })`

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/api/mercadopago/webhook` | Public, signature-verified |
| `POST` | `/api/mercadopago/refund` | Admin |
| `POST` | `/api/mercadopago/refund/cancel` | Admin |
| `POST` | `/api/mercadopago/sync` | Admin |
| `POST` | `/api/mercadopago/reconcile` | Admin or `x-cron-secret` |
| `GET` | `/api/mercadopago/status` | Admin |

Refund body:

```json
{ "paymentId": "123456", "amount": 50 }
```

Omit `amount` for a full refund.

Reconcile body:

```json
{ "externalReference": "order-123" }
```

For cron, send `x-cron-secret: $MP_CRON_SECRET`.

## Metadata and amounts

- Store your own order id in `externalReference`.
- Use `metadata` for non-sensitive references.
- Amounts are decimals in the account currency (`MXN` by default).
- The plugin flags `amountMismatch` when the Mercado Pago payment amount does not match the expected preference amount. Do not fulfill an order when this flag is set.

## Testing

Run the plugin checks:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

For end-to-end testing:

1. Create test credentials in the Mercado Pago developer dashboard.
2. Create test users and use the official test cards.
3. Expose your local app over HTTPS (Cloudflare Tunnel, ngrok, etc.).
4. Register `https://<tunnel>/api/mercadopago/webhook` and copy the secret.
5. Pay with Checkout Pro, verify the payment record, webhook event and your order update.
6. Test a refund from the payment record in the admin.

The Mercado Pago sandbox can be intermittent. Use the dashboard's webhook simulator and retry if a test notification does not arrive.

## Security

- Access tokens and webhook secrets stay in environment variables.
- The webhook validates signatures with `timingSafeEqual`.
- Payment status is always fetched from the Mercado Pago API.
- Admin endpoints use your access callback.
- Webhooks are rejected when the secret is missing unless explicitly allowed.
- Do not log full request headers or access tokens.

## License

MIT
