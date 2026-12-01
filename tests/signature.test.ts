import { describe, expect, it } from 'vitest'

import {
  buildSignatureManifest,
  computeSignature,
  parseSignatureHeader,
  verifyWebhookSignature,
} from '../src/lib/signature.js'

const secret = 'test-webhook-secret'
const dataId = '123456'
const requestId = 'request-123'
const ts = '1704908010'

function signedHeader(): string {
  const manifest = buildSignatureManifest({ dataId, requestId, ts })
  return `ts=${ts},v1=${computeSignature(manifest, secret)}`
}

describe('Mercado Pago webhook signatures', () => {
  it('parses ts and v1 from the x-signature header', () => {
    expect(parseSignatureHeader(signedHeader())).toEqual({
      ts,
      v1: computeSignature(buildSignatureManifest({ dataId, requestId, ts }), secret),
    })
  })

  it('builds the documented manifest and omits missing values', () => {
    expect(buildSignatureManifest({ dataId, requestId, ts })).toBe(
      'id:123456;request-id:request-123;ts:1704908010;',
    )
    expect(buildSignatureManifest({ dataId, ts })).toBe('id:123456;ts:1704908010;')
    expect(buildSignatureManifest({})).toBe('')
  })

  it('accepts a valid signature', () => {
    expect(
      verifyWebhookSignature({
        dataId,
        secret,
        xRequestId: requestId,
        xSignature: signedHeader(),
      }),
    ).toBe(true)
  })

  it('rejects invalid, missing or tampered signatures', () => {
    expect(
      verifyWebhookSignature({
        dataId: '999',
        secret,
        xRequestId: requestId,
        xSignature: signedHeader(),
      }),
    ).toBe(false)

    expect(
      verifyWebhookSignature({
        dataId,
        secret,
        xRequestId: requestId,
        xSignature: 'ts=1704908010,v1=deadbeef',
      }),
    ).toBe(false)

    expect(
      verifyWebhookSignature({
        dataId,
        secret: '',
        xRequestId: requestId,
        xSignature: signedHeader(),
      }),
    ).toBe(false)

    expect(
      verifyWebhookSignature({
        dataId,
        secret,
        xRequestId: requestId,
        xSignature: null,
      }),
    ).toBe(false)
  })
})
