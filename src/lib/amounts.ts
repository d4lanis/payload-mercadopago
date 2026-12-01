import type { MercadoPagoItem } from '../types.js'

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function calculatePreferenceTotal(
  items: MercadoPagoItem[],
  shipmentCost = 0,
): number {
  const itemsTotal = items.reduce((total, item) => {
    return total + Number(item.unitPrice) * Number(item.quantity)
  }, 0)

  return roundMoney(itemsTotal + shipmentCost)
}

export function amountsMatch(expected: unknown, actual: unknown): boolean {
  if (typeof expected !== 'number' || typeof actual !== 'number') return false
  if (!Number.isFinite(expected) || !Number.isFinite(actual)) return false
  return Math.abs(roundMoney(expected) - roundMoney(actual)) < 0.01
}

export function resolveCurrency(
  items: MercadoPagoItem[],
  fallback = 'MXN',
): string {
  return items.find((item) => item.currencyId)?.currencyId || fallback
}
