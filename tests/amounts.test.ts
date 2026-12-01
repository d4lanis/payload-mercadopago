import { describe, expect, it } from 'vitest'

import {
  amountsMatch,
  calculatePreferenceTotal,
  resolveCurrency,
  roundMoney,
} from '../src/lib/amounts.js'

describe('Mercado Pago amounts', () => {
  it('calculates preference totals with cents', () => {
    expect(
      calculatePreferenceTotal([
        { quantity: 2, title: 'Taco', unitPrice: 35.5 },
        { quantity: 1, title: 'Agua', unitPrice: 20.25 },
      ]),
    ).toBe(91.25)
  })

  it('rounds money safely', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3)
    expect(roundMoney(10.005)).toBe(10.01)
  })

  it('compares amounts with a one-cent tolerance', () => {
    expect(amountsMatch(100, 100.001)).toBe(true)
    expect(amountsMatch(100, 100.01)).toBe(false)
    expect(amountsMatch('100', 100)).toBe(false)
  })

  it('resolves the item currency or falls back to MXN', () => {
    expect(resolveCurrency([{ currencyId: 'ARS', quantity: 1, title: 'x', unitPrice: 1 }])).toBe(
      'ARS',
    )
    expect(resolveCurrency([{ quantity: 1, title: 'x', unitPrice: 1 }])).toBe('MXN')
  })
})
