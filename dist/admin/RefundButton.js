'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { toast, useConfig, useDocumentInfo } from '@payloadcms/ui';
import { useState } from 'react';
export function RefundButton() {
    const { config } = useConfig();
    const { data } = useDocumentInfo();
    const [amount, setAmount] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const paymentId = typeof data?.paymentId === 'string' ? data.paymentId : undefined;
    const status = typeof data?.status === 'string' ? data.status : undefined;
    const transactionAmount = typeof data?.transactionAmount === 'number' ? data.transactionAmount : undefined;
    const refundedAmount = typeof data?.refundedAmount === 'number' ? data.refundedAmount : 0;
    if (!paymentId || (status !== 'approved' && status !== 'authorized'))
        return null;
    const available = transactionAmount !== undefined ? Math.max(0, transactionAmount - refundedAmount) : undefined;
    if (available !== undefined && available <= 0)
        return null;
    const submit = async () => {
        setError(null);
        setLoading(true);
        const parsedAmount = amount.trim() ? Number(amount) : undefined;
        if (parsedAmount !== undefined && (!Number.isFinite(parsedAmount) || parsedAmount <= 0)) {
            setError('Ingresa un monto válido.');
            setLoading(false);
            return;
        }
        const finalAmount = parsedAmount ??
            (refundedAmount > 0 && available !== undefined ? available : undefined);
        try {
            const apiRoute = config.routes.api || '/api';
            const response = await fetch(`${apiRoute}/mercadopago/refund`, {
                body: JSON.stringify({ amount: finalAmount, paymentId }),
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
                method: 'POST',
            });
            const result = (await response.json());
            if (!response.ok) {
                throw new Error(result.error || 'No se pudo procesar el reembolso.');
            }
            toast.success('Reembolso procesado.');
            window.location.reload();
        }
        catch (caught) {
            const message = caught instanceof Error ? caught.message : 'No se pudo procesar el reembolso.';
            setError(message);
            toast.error(message);
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsxs("div", { style: {
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: 8,
            marginBottom: '1rem',
            padding: '1rem',
        }, children: [_jsx("div", { style: { fontWeight: 600, marginBottom: '0.35rem' }, children: "Reembolsar con Mercado Pago" }), _jsx("p", { style: { color: 'var(--theme-elevation-600)', fontSize: 13, margin: '0 0 0.75rem' }, children: available !== undefined
                    ? `Disponible para reembolso: ${available.toFixed(2)}`
                    : 'Deja el monto vacío para reembolsar el total.' }), _jsxs("div", { style: { alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }, children: [_jsx("input", { className: "text", inputMode: "decimal", onChange: (event) => setAmount(event.target.value), placeholder: "Monto (opcional)", style: { maxWidth: 180, padding: '0.5rem' }, type: "number", value: amount }), _jsx("button", { className: "btn btn--style-primary btn--size-small", disabled: loading, onClick: submit, type: "button", children: loading ? 'Procesando…' : 'Reembolsar' })] }), error ? (_jsx("p", { style: { color: 'var(--theme-error-500)', fontSize: 13, margin: '0.5rem 0 0' }, children: error })) : null] }));
}
//# sourceMappingURL=RefundButton.js.map