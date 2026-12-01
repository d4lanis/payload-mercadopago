import type { MercadoPagoItem } from '../types.js';
export declare function roundMoney(value: number): number;
export declare function calculatePreferenceTotal(items: MercadoPagoItem[], shipmentCost?: number): number;
export declare function amountsMatch(expected: unknown, actual: unknown): boolean;
export declare function resolveCurrency(items: MercadoPagoItem[], fallback?: string): string;
//# sourceMappingURL=amounts.d.ts.map