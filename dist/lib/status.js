const STATUS_MAP = {
    approved: 'approved',
    authorized: 'authorized',
    cancelled: 'cancelled',
    charged_back: 'charged_back',
    created: 'created',
    in_mediation: 'in_mediation',
    in_process: 'in_process',
    pending: 'pending',
    refunded: 'refunded',
    rejected: 'rejected',
};
const STATUS_RANK = {
    created: 0,
    pending: 1,
    in_process: 2,
    authorized: 3,
    approved: 4,
    in_mediation: 4,
    rejected: 4,
    cancelled: 4,
    refunded: 5,
    charged_back: 5,
    unknown: 0,
};
const FINAL_STATUSES = new Set(['refunded', 'charged_back']);
export function mapMercadoPagoStatus(status) {
    if (typeof status !== 'string')
        return 'unknown';
    return STATUS_MAP[status.trim().toLowerCase()] || 'unknown';
}
export function statusRank(status) {
    return STATUS_RANK[status] ?? 0;
}
export function isFinalStatus(status) {
    return FINAL_STATUSES.has(status);
}
/**
 * Mercado Pago can deliver webhooks out of order. Once a payment has been
 * approved or refunded, an older "pending"/"rejected" event must not roll it
 * back. This also lets a late approval win over an earlier rejection.
 */
export function shouldApplyStatus(previous, next) {
    if (!previous)
        return true;
    if (previous === next)
        return true;
    if (FINAL_STATUSES.has(previous))
        return false;
    if (previous === 'approved') {
        return next === 'refunded' || next === 'charged_back' || next === 'in_mediation';
    }
    if (next === 'unknown')
        return false;
    return statusRank(next) >= statusRank(previous);
}
export function normalizeStatus(status) {
    const mapped = mapMercadoPagoStatus(status);
    return mapped === 'unknown' ? 'pending' : mapped;
}
//# sourceMappingURL=status.js.map