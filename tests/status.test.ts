import { describe, expect, it } from 'vitest'

import {
  mapMercadoPagoStatus,
  normalizeStatus,
  shouldApplyStatus,
} from '../src/lib/status.js'

describe('Mercado Pago status handling', () => {
  it('maps Mercado Pago statuses', () => {
    expect(mapMercadoPagoStatus('approved')).toBe('approved')
    expect(mapMercadoPagoStatus('in_process')).toBe('in_process')
    expect(mapMercadoPagoStatus('charged_back')).toBe('charged_back')
    expect(mapMercadoPagoStatus('something_new')).toBe('unknown')
    expect(mapMercadoPagoStatus(undefined)).toBe('unknown')
  })

  it('normalizes unknown statuses to pending for API payments', () => {
    expect(normalizeStatus('something_new')).toBe('pending')
    expect(normalizeStatus('approved')).toBe('approved')
  })

  it('does not roll back an approved payment with an older pending event', () => {
    expect(shouldApplyStatus('approved', 'pending')).toBe(false)
    expect(shouldApplyStatus('approved', 'in_process')).toBe(false)
    expect(shouldApplyStatus('approved', 'rejected')).toBe(false)
  })

  it('accepts forward transitions and final statuses', () => {
    expect(shouldApplyStatus('pending', 'approved')).toBe(true)
    expect(shouldApplyStatus('pending', 'rejected')).toBe(true)
    expect(shouldApplyStatus('approved', 'refunded')).toBe(true)
    expect(shouldApplyStatus('approved', 'charged_back')).toBe(true)
    expect(shouldApplyStatus(undefined, 'approved')).toBe(true)
  })

  it('keeps refunded and charged_back payments final', () => {
    expect(shouldApplyStatus('refunded', 'approved')).toBe(false)
    expect(shouldApplyStatus('charged_back', 'approved')).toBe(false)
    expect(shouldApplyStatus('refunded', 'refunded')).toBe(true)
  })

  it('allows a late approval over a rejection', () => {
    expect(shouldApplyStatus('rejected', 'approved')).toBe(true)
  })
})
