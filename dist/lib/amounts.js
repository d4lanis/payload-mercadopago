export function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}
export function calculatePreferenceTotal(items, shipmentCost = 0) {
    const itemsTotal = items.reduce((total, item) => {
        return total + Number(item.unitPrice) * Number(item.quantity);
    }, 0);
    return roundMoney(itemsTotal + shipmentCost);
}
export function amountsMatch(expected, actual) {
    if (typeof expected !== 'number' || typeof actual !== 'number')
        return false;
    if (!Number.isFinite(expected) || !Number.isFinite(actual))
        return false;
    return Math.abs(roundMoney(expected) - roundMoney(actual)) < 0.01;
}
export function resolveCurrency(items, fallback = 'MXN') {
    return items.find((item) => item.currencyId)?.currencyId || fallback;
}
//# sourceMappingURL=amounts.js.map